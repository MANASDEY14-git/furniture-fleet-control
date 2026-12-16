import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  getSupplierOrderProgress,
  isSupplierOrderOverdue,
  type SupplierOrderStatus,
} from '@/lib/supplierOrderUtils';

export type SupplierOrderLineType = 'finished_item' | 'material';

export interface SupplierOrderLineInput {
  line_type: SupplierOrderLineType;
  item_id?: string | null;
  material_id?: string | null;
  variant_id?: string | null;
  quantity_ordered: number;
  unit_cost: number;
}

export interface CreateSupplierOrderInput {
  store_id: string;
  supplier_id: string;
  order_date: string;
  expected_date?: string | null;
  supplier_reference?: string | null;
  notes?: string | null;
  lines: SupplierOrderLineInput[];
}

export interface SupplierOrderLineView {
  id: string;
  supplier_order_id: string;
  store_id: string;
  line_type: SupplierOrderLineType;
  item_id: string | null;
  material_id: string | null;
  variant_id: string | null;
  quantity_ordered: number;
  unit_cost: number;
  line_total: number;
  quantity_received: number;
  quantity_outstanding: number;
  line_status: 'ordered' | 'partially_received' | 'received';
  display_name: string;
  variant_name: string | null;
  sku: string | null;
  unit_label: string | null;
}

export interface SupplierOrderView {
  id: string;
  store_id: string;
  store_name: string;
  store_location: string | null;
  store_gstin: string | null;
  supplier_id: string;
  supplier_name: string;
  supplier_phone: string | null;
  supplier_email: string | null;
  supplier_address: string | null;
  supplier_gstin: string | null;
  order_number: string;
  order_date: string;
  expected_date: string | null;
  supplier_reference: string | null;
  notes: string | null;
  status: SupplierOrderStatus;
  created_at: string;
  updated_at: string;
  lines: SupplierOrderLineView[];
  total_ordered_qty: number;
  total_received_qty: number;
  total_outstanding_qty: number;
  total_amount: number;
  is_overdue: boolean;
}

interface RawOrderLine {
  id: string;
  supplier_order_id: string;
  store_id: string;
  line_type: SupplierOrderLineType;
  item_id: string | null;
  material_id: string | null;
  variant_id: string | null;
  quantity_ordered: number;
  unit_cost: number;
  items?: { id: string; name: string } | null;
  item_variants?: { id: string; variant_name: string; sku: string | null } | null;
  materials?: { id: string; name: string; unit: string | null } | null;
}

interface RawSupplierOrder {
  id: string;
  store_id: string;
  supplier_id: string;
  order_number: string;
  order_date: string;
  expected_date: string | null;
  supplier_reference: string | null;
  notes: string | null;
  status: SupplierOrderStatus;
  created_at: string;
  updated_at: string;
  stores?: { id: string; name: string; location: string | null; gstin: string | null } | null;
  suppliers?: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    gstin: string | null;
  } | null;
  supplier_order_lines?: RawOrderLine[];
}

export const useSupplierOrders = (storeId?: string) => {
  return useQuery({
    queryKey: ['supplier-orders', storeId ?? 'all'],
    queryFn: async (): Promise<SupplierOrderView[]> => {
      let query = supabase
        .from('supplier_orders')
        .select(`
          id, store_id, supplier_id, order_number, order_date, expected_date,
          supplier_reference, notes, status, created_at, updated_at,
          stores (id, name, location, gstin),
          suppliers (id, name, phone, email, address, gstin),
          supplier_order_lines (
            id, supplier_order_id, store_id, line_type, item_id, material_id,
            variant_id, quantity_ordered, unit_cost,
            items (id, name),
            item_variants (id, variant_name, sku),
            materials (id, name, unit)
          )
        `)
        .order('order_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (storeId && storeId !== 'all') {
        query = query.eq('store_id', storeId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const orders = (data || []) as unknown as RawSupplierOrder[];
      const allLineIds = orders.flatMap((order) =>
        (order.supplier_order_lines || []).map((line) => line.id),
      );

      const receivedByLine = new Map<string, number>();

      if (allLineIds.length > 0) {
        const [itemReceipts, materialReceipts] = await Promise.all([
          supabase
            .from('purchases')
            .select('supplier_order_line_id, quantity, status')
            .in('supplier_order_line_id', allLineIds),
          supabase
            .from('material_purchases')
            .select('supplier_order_line_id, quantity')
            .in('supplier_order_line_id', allLineIds),
        ]);

        if (itemReceipts.error) throw itemReceipts.error;
        if (materialReceipts.error) throw materialReceipts.error;

        for (const receipt of itemReceipts.data || []) {
          if (!receipt.supplier_order_line_id || receipt.status === 'cancelled') continue;
          receivedByLine.set(
            receipt.supplier_order_line_id,
            (receivedByLine.get(receipt.supplier_order_line_id) || 0) + Number(receipt.quantity || 0),
          );
        }

        for (const receipt of materialReceipts.data || []) {
          if (!receipt.supplier_order_line_id) continue;
          receivedByLine.set(
            receipt.supplier_order_line_id,
            (receivedByLine.get(receipt.supplier_order_line_id) || 0) + Number(receipt.quantity || 0),
          );
        }
      }

      return orders.map((order) => {
        const rawLines = order.supplier_order_lines || [];
        const lines: SupplierOrderLineView[] = rawLines.map((line) => {
          const ordered = Number(line.quantity_ordered || 0);
          const unitCost = Number(line.unit_cost || 0);
          const received = receivedByLine.get(line.id) || 0;
          const progress = getSupplierOrderProgress(ordered, received);

          const displayName =
            line.line_type === 'finished_item'
              ? line.items?.name || 'Unnamed Item'
              : line.materials?.name || 'Unnamed Material';

          return {
            id: line.id,
            supplier_order_id: line.supplier_order_id,
            store_id: line.store_id,
            line_type: line.line_type,
            item_id: line.item_id,
            material_id: line.material_id,
            variant_id: line.variant_id,
            quantity_ordered: ordered,
            unit_cost: unitCost,
            line_total: ordered * unitCost,
            quantity_received: progress.received,
            quantity_outstanding: progress.outstanding,
            line_status: progress.status,
            display_name: displayName,
            variant_name: line.item_variants?.variant_name || null,
            sku: line.item_variants?.sku || null,
            unit_label: line.line_type === 'material' ? line.materials?.unit || null : 'pcs',
          };
        });

        const totalOrderedQty = lines.reduce((sum, l) => sum + l.quantity_ordered, 0);
        const totalReceivedQty = lines.reduce((sum, l) => sum + l.quantity_received, 0);
        const totalOutstandingQty = lines.reduce((sum, l) => sum + l.quantity_outstanding, 0);
        const totalAmount = lines.reduce((sum, l) => sum + l.line_total, 0);

        return {
          id: order.id,
          store_id: order.store_id,
          store_name: order.stores?.name || 'Unknown Store',
          store_location: order.stores?.location || null,
          store_gstin: order.stores?.gstin || null,
          supplier_id: order.supplier_id,
          supplier_name: order.suppliers?.name || 'Unknown Supplier',
          supplier_phone: order.suppliers?.phone || null,
          supplier_email: order.suppliers?.email || null,
          supplier_address: order.suppliers?.address || null,
          supplier_gstin: order.suppliers?.gstin || null,
          order_number: order.order_number,
          order_date: order.order_date,
          expected_date: order.expected_date,
          supplier_reference: order.supplier_reference,
          notes: order.notes,
          status: order.status,
          created_at: order.created_at,
          updated_at: order.updated_at,
          lines,
          total_ordered_qty: totalOrderedQty,
          total_received_qty: totalReceivedQty,
          total_outstanding_qty: totalOutstandingQty,
          total_amount: totalAmount,
          is_overdue: isSupplierOrderOverdue(order.expected_date, order.status),
        };
      });
    },
  });
};

export const useCreateSupplierOrder = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (input: CreateSupplierOrderInput) => {
      const payload = input.lines.map((line) => ({
        line_type: line.line_type,
        item_id: line.line_type === 'finished_item' ? line.item_id || null : null,
        material_id: line.line_type === 'material' ? line.material_id || null : null,
        variant_id: line.line_type === 'finished_item' ? line.variant_id || null : null,
        quantity_ordered: line.quantity_ordered,
        unit_cost: line.unit_cost,
      }));

      const { data, error } = await supabase.rpc('create_supplier_order', {
        p_store_id: input.store_id,
        p_supplier_id: input.supplier_id,
        p_order_date: input.order_date,
        p_expected_date: input.expected_date || null,
        p_supplier_reference: input.supplier_reference || null,
        p_notes: input.notes || null,
        p_lines: payload,
      });

      if (error) throw error;
      return data as { id: string; order_number: string };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['supplier-orders'] });
      toast({
        title: 'Supplier order created',
        description: `Order ${result.order_number} saved as draft.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to create supplier order',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useSetSupplierOrderStatus = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      orderId,
      status,
    }: {
      orderId: string;
      status: 'ordered' | 'cancelled';
    }) => {
      const { data, error } = await supabase.rpc('set_supplier_order_status', {
        p_order_id: orderId,
        p_status: status,
      });
      if (error) throw error;
      return data as { id: string; status: SupplierOrderStatus };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['supplier-orders'] });
      toast({
        title: 'Order status updated',
        description:
          result.status === 'ordered'
            ? 'Supplier order marked as ordered.'
            : 'Supplier order cancelled.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to update status',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};
