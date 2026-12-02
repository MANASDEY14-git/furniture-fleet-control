
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useFinancialYear } from '@/contexts/FinancialYearContext';

export type PaymentMethod = 'cash' | 'upi' | 'bank_transfer' | 'debit_card' | 'credit_card' | 'cheque' | 'online_wallet' | 'other';

export interface Payment {
  id: string;
  store_id: string;
  supplier_id?: string;
  amount: number;
  type: 'Payment' | 'Receipt';
  date: string;
  description?: string;
  created_at: string;
  payment_method?: PaymentMethod;
  bank_account_id?: string;
  transaction_reference?: string;
  upi_id?: string;
  card_last_four?: string;
  payment_gateway?: string;
  cheque_number?: string;
  cheque_date?: string;
  bank_charges?: number;
  net_amount?: number;
  payment_status?: 'pending' | 'completed' | 'failed' | 'cancelled';
  cleared_at?: string;
  notes?: string;
}

export interface CreatePaymentData {
  store_id: string;
  supplier_id?: string;
  amount: number;
  type: 'Payment' | 'Receipt';
  date: string;
  description?: string;
  payment_method?: PaymentMethod;
  bank_account_id?: string;
  transaction_reference?: string;
  upi_id?: string;
  card_last_four?: string;
  payment_gateway?: string;
  cheque_number?: string;
  cheque_date?: string;
  bank_charges?: number;
  payment_status?: 'pending' | 'completed' | 'failed' | 'cancelled';
  notes?: string;
}

export const usePayments = () => {
  const { selectedYear } = useFinancialYear();
  return useQuery({
    queryKey: ['payments', selectedYear?.id],
    enabled: !!selectedYear,
    queryFn: async () => {
      let query = supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false });
      if (selectedYear) {
        query = query.gte('date', selectedYear.start_date).lte('date', selectedYear.end_date);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as Payment[];
    },
  });
};

export const useCreatePayment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreatePaymentData) => {
      const { data: payment, error } = await supabase
        .from('payments')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return payment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-balances'] });
      queryClient.invalidateQueries({ queryKey: ['sale-payment-status'] });
      queryClient.invalidateQueries({ queryKey: ['secure-sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['sale-payments-for-orders'] });
      queryClient.invalidateQueries({ queryKey: ['real-dashboard-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['bank-transactions'] });
      toast({
        title: "Success",
        description: "Transaction recorded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to record transaction: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};

export interface CancelPaymentParams {
  id: string;
  reason?: string;
}

export const useCancelPayment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: string | CancelPaymentParams) => {
      const id = typeof params === 'string' ? params : params.id;
      const reason = typeof params === 'string' ? 'Cancelled by user' : (params.reason || 'Cancelled by user');
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('payments')
        .update({
          payment_status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          cancelled_by: user?.id,
          cancellation_reason: reason,
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['customer-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['bank-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['sale-payment-status'] });
      toast({
        title: "Cancelled",
        description: "Transaction has been cancelled and reversed in accordance with statutory audit rules.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to cancel transaction: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};

export const useDeletePayment = useCancelPayment;

export interface UpdatePaymentMetadataParams {
  id: string;
  description?: string;
  transaction_reference?: string;
  notes?: string;
}

export const useUpdatePaymentMetadata = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: UpdatePaymentMetadataParams) => {
      const { data, error } = await (supabase as any).rpc('update_payment_metadata', {
        p_payment_id: params.id,
        p_description: params.description ?? null,
        p_transaction_reference: params.transaction_reference ?? null,
        p_notes: params.notes ?? null,
      });

      if (error) throw error;
      return data as Payment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['bank-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['sale-payments-for-orders'] });
      queryClient.invalidateQueries({ queryKey: ['sale-payment-status'] });
      toast({
        title: "Details Updated",
        description: "Payment description and reference details saved (amounts remain locked).",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: `Failed to update payment details: ${error.message}`,
        variant: "destructive",
      });
    },
  });
};
