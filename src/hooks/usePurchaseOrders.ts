import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { resolveSupplierOrderLineMatch } from '@/hooks/useSupplierOrderMatching';

interface PurchaseOrderItem {
  item_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  variant_id?: string;
  supplier_order_line_id?: string | null;
}

interface CreatePurchaseOrderData {
  order_number: string;
  store_id: string;
  supplier_id?: string;
  date: string;
  round_off?: number;
  items: PurchaseOrderItem[];
}

export const useCreatePurchaseOrder = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreatePurchaseOrderData) => {
      const reservedQuantities = new Map<string, number>();
      const matchedLineIds: (string | null)[] = [];

      for (const item of data.items) {
        let matchedLineId = item.supplier_order_line_id ?? null;
        if (!matchedLineId) {
          matchedLineId = await resolveSupplierOrderLineMatch({
            storeId: data.store_id,
            supplierId: data.supplier_id,
            lineType: 'finished_item',
            itemId: item.item_id,
            variantId: item.variant_id || null,
            quantity: item.quantity,
            reservedQuantities,
          });
        }
        if (matchedLineId) {
          reservedQuantities.set(
            matchedLineId,
            (reservedQuantities.get(matchedLineId) || 0) + item.quantity,
          );
        }
        matchedLineIds.push(matchedLineId);
      }

      // Create individual purchase records for each item.
      // The invoice-level round off is stored once, on the first row.
      const purchasePromises = data.items.map((item, index) =>
        supabase
          .from('purchases')
          .insert([{
            store_id: data.store_id,
            supplier_id: data.supplier_id,
            item_id: item.item_id,
            variant_id: item.variant_id,
            item_name: item.item_name,
            quantity: item.quantity,
            total_cost: item.total_price,
            round_off: index === 0 ? (data.round_off || 0) : 0,
            date: data.date,
            invoice_number: data.order_number,
            supplier_order_line_id: matchedLineIds[index],
          }])
          .select()
          .single()
      );

      const results = await Promise.all(purchasePromises);
      
      // Check for errors
      const errors = results.filter(result => result.error);
      if (errors.length > 0) {
        throw new Error(errors[0].error.message);
      }

      // Stock is automatically updated by database triggers
      return results.map(result => result.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-orders'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['item-variants'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-balances'] });
      queryClient.invalidateQueries({ queryKey: ['real-dashboard-metrics'] });
      toast({
        title: "Success",
        description: "Purchase order created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create purchase order: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};