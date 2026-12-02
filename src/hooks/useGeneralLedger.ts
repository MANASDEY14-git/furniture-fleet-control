import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ChartOfAccount {
  id: string;
  code: string;
  name: string;
  account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  classification: string;
  normal_balance: 'debit' | 'credit';
  parent_id?: string;
  is_group: boolean;
  is_active: boolean;
  description?: string;
}

export interface TrialBalanceItem {
  account_id: string;
  code: string;
  name: string;
  account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  classification: string;
  normal_balance: 'debit' | 'credit';
  total_debit: number;
  total_credit: number;
  net_balance: number;
}

export interface JournalEntryLine {
  id?: string;
  account_id: string;
  debit_amount: number;
  credit_amount: number;
  narration?: string;
  line_order?: number;
  account?: {
    code: string;
    name: string;
  };
}

export interface JournalEntry {
  id: string;
  entry_number: string;
  entry_date: string;
  voucher_type: 'contra' | 'payment' | 'receipt' | 'journal' | 'sales' | 'purchase' | 'credit_note' | 'debit_note';
  store_id?: string;
  reference_type?: string;
  reference_id?: string;
  narration?: string;
  total_debit: number;
  total_credit: number;
  status: 'draft' | 'posted' | 'cancelled';
  created_at: string;
  journal_entry_lines?: JournalEntryLine[];
}

export interface PostJournalEntryParams {
  voucher_type: 'contra' | 'payment' | 'receipt' | 'journal' | 'sales' | 'purchase' | 'credit_note' | 'debit_note';
  entry_date: string;
  narration?: string;
  store_id?: string;
  reference_type?: string;
  reference_id?: string;
  lines: {
    account_id: string;
    debit_amount: number;
    credit_amount: number;
    narration?: string;
  }[];
}

export interface LedgerStatementEntry {
  entry_id: string;
  entry_number: string;
  entry_date: string;
  voucher_type: string;
  narration: string;
  debit_amount: number;
  credit_amount: number;
  running_balance: number;
  reference_type?: string;
  reference_id?: string;
}

export interface LedgerStatementResponse {
  account: {
    id: string;
    code: string;
    name: string;
    account_type: string;
    classification: string;
    normal_balance: string;
  };
  from_date: string;
  to_date: string;
  opening_balance: number;
  total_debit: number;
  total_credit: number;
  closing_balance: number;
  entries: LedgerStatementEntry[];
}

export interface ScheduleIIIPnLResponse {
  from_date: string;
  to_date: string;
  revenue: {
    total: number;
    accounts: Array<{ id: string; code: string; name: string; classification: string; amount: number }>;
  };
  cogs: {
    total: number;
    accounts: Array<{ id: string; code: string; name: string; classification: string; amount: number }>;
  };
  gross_profit: number;
  gross_margin_pct: number;
  operating_expenses: {
    total: number;
    accounts: Array<{ id: string; code: string; name: string; classification: string; amount: number }>;
  };
  ebitda: number;
  net_profit: number;
  net_margin_pct: number;
}

export interface ScheduleIIIBalanceSheetResponse {
  as_of_date: string;
  equity_and_liabilities: {
    shareholders_funds: {
      capital_accounts: Array<{ id: string; code: string; name: string; balance: number }>;
      capital_total: number;
      retained_earnings: number;
      current_period_pnl: number;
      total: number;
    };
    non_current_liabilities: {
      accounts: Array<{ id: string; code: string; name: string; balance: number }>;
      total: number;
    };
    current_liabilities: {
      accounts: Array<{ id: string; code: string; name: string; classification: string; balance: number }>;
      total: number;
    };
    total: number;
  };
  assets: {
    non_current_assets: {
      fixed_assets: Array<{ id: string; code: string; name: string; balance: number }>;
      total: number;
    };
    current_assets: {
      accounts: Array<{ id: string; code: string; name: string; classification: string; balance: number }>;
      total: number;
    };
    total: number;
  };
  is_balanced: boolean;
  variance: number;
}

export interface AgingEntity {
  entity_id: string;
  entity_name: string;
  phone: string;
  total_balance: number;
  bucket_0_30: number;
  bucket_31_60: number;
  bucket_61_90: number;
  bucket_90_plus: number;
  invoices_count: number;
}

export interface AgingAnalysisResponse {
  type: 'receivables' | 'payables';
  as_of_date: string;
  summary: {
    total_outstanding: number;
    bucket_0_30: number;
    bucket_31_60: number;
    bucket_61_90: number;
    bucket_90_plus: number;
  };
  entities: AgingEntity[];
}

export interface BankReconciliationResponse {
  bank_account: {
    id: string;
    account_name: string;
    account_number: string;
    bank_name: string;
  };
  as_of_date: string;
  book_balance: number;
  unreconciled_withdrawals: number;
  unreconciled_deposits: number;
  estimated_statement_balance: number;
  transactions: Array<{
    id: string;
    date: string;
    type: string;
    amount: number;
    payment_method: string;
    transaction_reference: string | null;
    cheque_number: string | null;
    description: string | null;
    cleared_at: string | null;
    is_reconciled: boolean;
  }>;
}

export const useChartOfAccounts = () => {
  return useQuery({
    queryKey: ['chart-of-accounts'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('chart_of_accounts')
        .select('*')
        .order('code', { ascending: true });

      if (error) throw error;
      return (data || []) as ChartOfAccount[];
    },
  });
};

export const useTrialBalance = () => {
  return useQuery({
    queryKey: ['trial-balance'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('view_trial_balance')
        .select('*')
        .order('code', { ascending: true });

      if (error) throw error;
      return (data || []).map((row: any) => ({
        ...row,
        total_debit: parseFloat(row.total_debit || '0'),
        total_credit: parseFloat(row.total_credit || '0'),
        net_balance: parseFloat(row.net_balance || '0'),
      })) as TrialBalanceItem[];
    },
  });
};

export const useJournalEntries = () => {
  return useQuery({
    queryKey: ['journal-entries'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('journal_entries')
        .select(`
          *,
          journal_entry_lines(
            id,
            account_id,
            debit_amount,
            credit_amount,
            narration,
            line_order,
            account:chart_of_accounts(code, name)
          )
        `)
        .order('entry_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as JournalEntry[];
    },
  });
};

export const usePostJournalEntry = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: PostJournalEntryParams) => {
      const { data, error } = await (supabase as any).rpc('post_journal_entry_atomic', {
        p_voucher_type: params.voucher_type,
        p_entry_date: params.entry_date,
        p_narration: params.narration || null,
        p_store_id: params.store_id || null,
        p_reference_type: params.reference_type || 'manual',
        p_reference_id: params.reference_id || null,
        p_lines: params.lines,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-entries'] });
      queryClient.invalidateQueries({ queryKey: ['trial-balance'] });
      queryClient.invalidateQueries({ queryKey: ['ledger-statement'] });
      queryClient.invalidateQueries({ queryKey: ['schedule-iii-pnl'] });
      queryClient.invalidateQueries({ queryKey: ['schedule-iii-bs'] });
      toast({
        title: "Voucher Posted",
        description: "Double-entry journal voucher balanced and posted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Posting Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useLedgerStatement = (
  accountId: string | null,
  fromDate: string,
  toDate: string,
  storeId?: string
) => {
  return useQuery({
    queryKey: ['ledger-statement', accountId, fromDate, toDate, storeId],
    queryFn: async () => {
      if (!accountId) return null;
      const { data, error } = await (supabase as any).rpc('get_ledger_account_statement', {
        p_account_id: accountId,
        p_from_date: fromDate,
        p_to_date: toDate,
        p_store_id: storeId || null,
      });

      if (error) throw error;
      return data as LedgerStatementResponse;
    },
    enabled: !!accountId,
  });
};

export const useScheduleIIIPnL = (
  fromDate: string,
  toDate: string,
  storeId?: string
) => {
  return useQuery({
    queryKey: ['schedule-iii-pnl', fromDate, toDate, storeId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc('get_schedule_iii_profit_and_loss', {
        p_from_date: fromDate,
        p_to_date: toDate,
        p_store_id: storeId || null,
      });

      if (error) throw error;
      return data as ScheduleIIIPnLResponse;
    },
  });
};

export const useScheduleIIIBalanceSheet = (
  asOfDate: string,
  storeId?: string
) => {
  return useQuery({
    queryKey: ['schedule-iii-bs', asOfDate, storeId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc('get_schedule_iii_balance_sheet', {
        p_as_of_date: asOfDate,
        p_store_id: storeId || null,
      });

      if (error) throw error;
      return data as ScheduleIIIBalanceSheetResponse;
    },
  });
};

export const useAgingAnalysis = (
  type: 'receivables' | 'payables',
  asOfDate: string,
  storeId?: string
) => {
  return useQuery({
    queryKey: ['aging-analysis', type, asOfDate, storeId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc('get_aging_analysis', {
        p_type: type,
        p_as_of_date: asOfDate,
        p_store_id: storeId || null,
      });

      if (error) throw error;
      return data as AgingAnalysisResponse;
    },
  });
};

export const useBankReconciliationStatement = (
  bankAccountId: string | null,
  asOfDate: string
) => {
  return useQuery({
    queryKey: ['bank-reconciliation', bankAccountId, asOfDate],
    queryFn: async () => {
      if (!bankAccountId) return null;
      const { data, error } = await (supabase as any).rpc('get_bank_reconciliation_statement', {
        p_bank_account_id: bankAccountId,
        p_as_of_date: asOfDate,
      });

      if (error) throw error;
      return data as BankReconciliationResponse;
    },
    enabled: !!bankAccountId,
  });
};

export const useReconcileBankTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ paymentId, clearedAt }: { paymentId: string; clearedAt?: string }) => {
      const { data, error } = await (supabase as any).rpc('reconcile_bank_transaction', {
        p_payment_id: paymentId,
        p_cleared_at: clearedAt || new Date().toISOString(),
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-reconciliation'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      toast({
        title: "Reconciled",
        description: "Bank transaction cleared status updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Reconciliation Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
