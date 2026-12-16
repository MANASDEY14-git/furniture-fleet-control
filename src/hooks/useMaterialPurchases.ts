import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useFinancialYear } from '@/contexts/FinancialYearContext';
import { resolveSupplierOrderLineMatch } from '@/hooks/useSupplierOrderMatching';

export interface MaterialPurchase {
  id: string;
  material_id: string;
  supplier_id?: string;
  store_id?: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  round_off?: number;
  invoice_number?: string;
  date: string;
  created_at: string;
  materials: {
    id: string;
    name: string;
    unit?: string;
  };
  suppliers?: {
    id: string;
    name: string;
  } | null;
}

export interface CreateMaterialPurchaseData {
  material_id: string;
  supplier_id?: string;
  store_id?: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  round_off?: number;
  invoice_number?: string;
  date: string;
  supplier_order_line_id?: string | null;
}

export interface CreateMultipleMaterialPurchasesData {
  invoiceNumber: string;
  invoiceDate: string;
  supplierId?: string;
  storeId?: string;
  round_off?: number;
  items: {
    material_id: string;
    materialName?: string;
    quantity: number;
    unit_cost: number;
    total_cost: number;
    supplier_order_line_id?: string | null;
  }[];
}

export const useMaterialPurchases = (storeId?: string) => {
  const { selectedYear } = useFinancialYear();
  return useQuery({
    queryKey: ['material-purchases', storeId, selectedYear?.id],
    enabled: !!selectedYear,
    queryFn: async () => {
      let query = supabase
        .from('material_purchases')
        .select(`
          *,
          materials (
            id,
            name,
            unit
          ),
          suppliers (
            id,
            name
          )
        `)
        .order('date', { ascending: false });

      if (storeId) {
        query = query.eq('store_id', storeId);
      }
      if (selectedYear) {
        query = query
          .gte('date', selectedYear.start_date)
          .lte('date', selectedYear.end_date);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as MaterialPurchase[];
    },
  });
};


export const useCreateMaterialPurchase = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateMaterialPurchaseData & { materialName?: string }) => {
      const matchedLineId = data.supplier_order_line_id ?? await resolveSupplierOrderLineMatch({
        storeId: data.store_id,
        supplierId: data.supplier_id,
        lineType: 'material',
        materialId: data.material_id,
        quantity: data.quantity,
      });

      const { data: purchase, error } = await supabase
        .from('material_purchases')
        .insert([{
          material_id: data.material_id,
          supplier_id: data.supplier_id,
          store_id: data.store_id,
          quantity: data.quantity,
          unit_cost: data.unit_cost,
          total_cost: data.total_cost,
          round_off: data.round_off || 0,
          invoice_number: data.invoice_number,
          date: data.date,
          supplier_order_line_id: matchedLineId,
        }])
        .select()
        .single();

      if (error) throw error;
      return purchase;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-purchases'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-orders'] });
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      queryClient.invalidateQueries({ queryKey: ['material-stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-balances'] });
      toast({
        title: "Success",
        description: "Material purchase recorded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to record material purchase: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};

export const useCreateMultipleMaterialPurchases = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateMultipleMaterialPurchasesData) => {
      const reservedQuantities = new Map<string, number>();
      const matchedLineIds: (string | null)[] = [];

      for (const item of data.items) {
        let matchedLineId = item.supplier_order_line_id ?? null;
        if (!matchedLineId) {
          matchedLineId = await resolveSupplierOrderLineMatch({
            storeId: data.storeId,
            supplierId: data.supplierId,
            lineType: 'material',
            materialId: item.material_id,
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

      const purchases = data.items.map((item, index) => ({
        material_id: item.material_id,
        supplier_id: data.supplierId || null,
        store_id: data.storeId || null,
        quantity: item.quantity,
        unit_cost: item.unit_cost,
        total_cost: item.total_cost,
        round_off: index === 0 ? (data.round_off || 0) : 0,
        invoice_number: data.invoiceNumber,
        date: data.invoiceDate,
        supplier_order_line_id: matchedLineIds[index],
      }));

      const { data: result, error } = await supabase
        .from('material_purchases')
        .insert(purchases)
        .select();

      if (error) throw error;
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-purchases'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-orders'] });
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      queryClient.invalidateQueries({ queryKey: ['material-stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-balances'] });
      toast({
        title: "Success",
        description: `${variables.items.length} material purchase(s) recorded successfully`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to record material purchases: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};