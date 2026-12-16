import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useFinancialYear } from '@/contexts/FinancialYearContext';
import { resolveSupplierOrderLineMatch } from '@/hooks/useSupplierOrderMatching';
import type { Purchase, CreatePurchaseData } from '@/types';

export const usePurchases = () => {
  const { selectedYear } = useFinancialYear();
  return useQuery({
    queryKey: ['purchases', selectedYear?.id],
    enabled: !!selectedYear,
    queryFn: async (): Promise<Purchase[]> => {
      let query = supabase
        .from('purchases')
        .select('*')
        .order('created_at', { ascending: false });
      if (selectedYear) {
        query = query.gte('date', selectedYear.start_date).lte('date', selectedYear.end_date);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as Purchase[];
    },
  });
};

export const useCreatePurchase = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreatePurchaseData & { createNewItem?: boolean; itemData?: { name: string; category_id: string; selling_price: number; brand?: string | null }; variant_id?: string; supplier_order_line_id?: string | null }) => {
      // If creating a new item, add it to inventory first
      if (data.createNewItem && data.itemData) {
        const { data: newItem, error: itemError } = await supabase
          .from('items')
          .insert([{
            name: data.itemData.name,
            category_id: data.itemData.category_id,
            store_id: data.store_id,
            supplier_id: data.supplier_id,
            quantity_available: 0, // Set to 0 initially, trigger will add purchase quantity
            cost_price: data.total_cost / data.quantity,
            selling_price: data.itemData.selling_price,
            stock_received_date: data.date
          }])
          .select()
          .single();

        if (itemError) throw itemError;
        
        // Update purchase data with new item ID
        data.item_id = newItem.id;
        data.item_name = newItem.name;
      }

      const matchedLineId = data.supplier_order_line_id ?? (
        data.createNewItem
          ? null
          : await resolveSupplierOrderLineMatch({
              storeId: data.store_id,
              supplierId: data.supplier_id,
              lineType: 'finished_item',
              itemId: data.item_id,
              variantId: data.variant_id || null,
              quantity: data.quantity,
            })
      );

      const { data: purchase, error: purchaseError } = await supabase
        .from('purchases')
        .insert([{
          store_id: data.store_id,
          item_id: data.item_id,
          variant_id: data.variant_id || null,
          item_name: data.item_name,
          supplier_id: data.supplier_id,
          invoice_number: data.invoice_number,
          quantity: data.quantity,
          total_cost: data.total_cost,
          date: data.date,
          supplier_order_line_id: matchedLineId,
        }])
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // The database function will handle stock updates automatically
      // No need for manual stock updates here since the trigger handles it

      return purchase;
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
        description: "Purchase recorded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to record purchase: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};

export interface CancelPurchaseParams {
  id: string;
  reason?: string;
}

export const useCancelPurchase = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: string | CancelPurchaseParams) => {
      const id = typeof params === 'string' ? params : params.id;
      const reason = typeof params === 'string' ? 'Cancelled by user' : (params.reason || 'Cancelled by user');
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await (supabase as any)
        .from('purchases')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          cancelled_by: user?.id,
          cancellation_reason: reason,
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger'] });
      toast({
        title: "Cancelled",
        description: "Purchase has been cancelled in accordance with statutory audit rules.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to cancel purchase: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};

export const useDeletePurchase = useCancelPurchase;
