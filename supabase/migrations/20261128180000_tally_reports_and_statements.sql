-- Migration: 20261128180000_tally_reports_and_statements.sql
-- Goal: Phase 4 - Tally ERP Parity, Individual Ledger Statements, Schedule III P&L, Balance Sheet, and Aging Analysis

-- 1. Individual Ledger Account Statement RPC
CREATE OR REPLACE FUNCTION public.get_ledger_account_statement(
  p_account_id UUID,
  p_from_date DATE DEFAULT (CURRENT_DATE - INTERVAL '30 days')::DATE,
  p_to_date DATE DEFAULT CURRENT_DATE,
  p_store_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_account RECORD;
  v_opening_balance NUMERIC(15,2) := 0;
  v_total_debit NUMERIC(15,2) := 0;
  v_total_credit NUMERIC(15,2) := 0;
  v_closing_balance NUMERIC(15,2) := 0;
  v_running_balance NUMERIC(15,2) := 0;
  v_entries JSONB := '[]'::jsonb;
  v_row RECORD;
BEGIN
  -- Fetch Account Info
  SELECT id, code, name, account_type, classification, normal_balance
  INTO v_account
  FROM public.chart_of_accounts
  WHERE id = p_account_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Chart of Accounts entry not found for ID: %', p_account_id;
  END IF;

  -- 1. Calculate Opening Balance before p_from_date
  SELECT 
    CASE 
      WHEN v_account.normal_balance = 'debit' THEN
        COALESCE(SUM(jel.debit_amount), 0) - COALESCE(SUM(jel.credit_amount), 0)
      ELSE
        COALESCE(SUM(jel.credit_amount), 0) - COALESCE(SUM(jel.debit_amount), 0)
    END INTO v_opening_balance
  FROM public.journal_entry_lines jel
  JOIN public.journal_entries je ON je.id = jel.journal_entry_id
  WHERE jel.account_id = p_account_id
    AND je.entry_date < p_from_date
    AND je.status = 'posted'
    AND (p_store_id IS NULL OR je.store_id = p_store_id);

  v_running_balance := v_opening_balance;

  -- 2. Fetch Period Transactions and calculate running balance
  FOR v_row IN (
    SELECT 
      je.id AS entry_id,
      je.entry_number,
      je.entry_date,
      je.voucher_type,
      COALESCE(jel.narration, je.narration) AS narration,
      jel.debit_amount,
      jel.credit_amount,
      je.reference_type,
      je.reference_id
    FROM public.journal_entry_lines jel
    JOIN public.journal_entries je ON je.id = jel.journal_entry_id
    WHERE jel.account_id = p_account_id
      AND je.entry_date >= p_from_date
      AND je.entry_date <= p_to_date
      AND je.status = 'posted'
      AND (p_store_id IS NULL OR je.store_id = p_store_id)
    ORDER BY je.entry_date ASC, je.created_at ASC, jel.line_order ASC
  )
  LOOP
    v_total_debit := v_total_debit + v_row.debit_amount;
    v_total_credit := v_total_credit + v_row.credit_amount;

    IF v_account.normal_balance = 'debit' THEN
      v_running_balance := v_running_balance + (v_row.debit_amount - v_row.credit_amount);
    ELSE
      v_running_balance := v_running_balance + (v_row.credit_amount - v_row.debit_amount);
    END IF;

    v_entries := v_entries || jsonb_build_object(
      'entry_id', v_row.entry_id,
      'entry_number', v_row.entry_number,
      'entry_date', v_row.entry_date,
      'voucher_type', v_row.voucher_type,
      'narration', v_row.narration,
      'debit_amount', v_row.debit_amount,
      'credit_amount', v_row.credit_amount,
      'running_balance', v_running_balance,
      'reference_type', v_row.reference_type,
      'reference_id', v_row.reference_id
    );
  END LOOP;

  v_closing_balance := v_running_balance;

  RETURN jsonb_build_object(
    'account', jsonb_build_object(
      'id', v_account.id,
      'code', v_account.code,
      'name', v_account.name,
      'account_type', v_account.account_type,
      'classification', v_account.classification,
      'normal_balance', v_account.normal_balance
    ),
    'from_date', p_from_date,
    'to_date', p_to_date,
    'opening_balance', v_opening_balance,
    'total_debit', v_total_debit,
    'total_credit', v_total_credit,
    'closing_balance', v_closing_balance,
    'entries', v_entries
  );
END;
$$;

-- 2. Statutory Schedule III Profit and Loss RPC
CREATE OR REPLACE FUNCTION public.get_schedule_iii_profit_and_loss(
  p_from_date DATE DEFAULT date_trunc('year', CURRENT_DATE)::DATE,
  p_to_date DATE DEFAULT CURRENT_DATE,
  p_store_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_revenue_rows JSONB := '[]'::jsonb;
  v_cogs_rows JSONB := '[]'::jsonb;
  v_opex_rows JSONB := '[]'::jsonb;
  
  v_total_revenue NUMERIC(15,2) := 0;
  v_total_cogs NUMERIC(15,2) := 0;
  v_gross_profit NUMERIC(15,2) := 0;
  v_gross_margin_pct NUMERIC(5,2) := 0;
  v_total_opex NUMERIC(15,2) := 0;
  v_net_profit NUMERIC(15,2) := 0;
  v_net_margin_pct NUMERIC(5,2) := 0;
  
  v_rec RECORD;
BEGIN
  -- Revenue Accounts (Sales Accounts, Direct Incomes)
  FOR v_rec IN (
    SELECT 
      coa.id,
      coa.code,
      coa.name,
      coa.classification,
      COALESCE(SUM(jel.credit_amount) - SUM(jel.debit_amount), 0) AS net_amount
    FROM public.chart_of_accounts coa
    LEFT JOIN public.journal_entry_lines jel ON jel.account_id = coa.id
    LEFT JOIN public.journal_entries je ON je.id = jel.journal_entry_id
      AND je.entry_date >= p_from_date 
      AND je.entry_date <= p_to_date
      AND je.status = 'posted'
      AND (p_store_id IS NULL OR je.store_id = p_store_id)
    WHERE coa.account_type = 'revenue'
      AND coa.is_group = false
    GROUP BY coa.id, coa.code, coa.name, coa.classification
    ORDER BY coa.code
  )
  LOOP
    IF v_rec.net_amount <> 0 THEN
      v_revenue_rows := v_revenue_rows || jsonb_build_object(
        'id', v_rec.id,
        'code', v_rec.code,
        'name', v_rec.name,
        'classification', v_rec.classification,
        'amount', v_rec.net_amount
      );
      v_total_revenue := v_total_revenue + v_rec.net_amount;
    END IF;
  END LOOP;

  -- Cost of Goods Sold (Purchases, Direct Manufacturing Expenses)
  FOR v_rec IN (
    SELECT 
      coa.id,
      coa.code,
      coa.name,
      coa.classification,
      COALESCE(SUM(jel.debit_amount) - SUM(jel.credit_amount), 0) AS net_amount
    FROM public.chart_of_accounts coa
    LEFT JOIN public.journal_entry_lines jel ON jel.account_id = coa.id
    LEFT JOIN public.journal_entries je ON je.id = jel.journal_entry_id
      AND je.entry_date >= p_from_date 
      AND je.entry_date <= p_to_date
      AND je.status = 'posted'
      AND (p_store_id IS NULL OR je.store_id = p_store_id)
    WHERE coa.account_type = 'expense'
      AND coa.classification IN ('Purchase Accounts', 'Direct Expenses')
      AND coa.is_group = false
    GROUP BY coa.id, coa.code, coa.name, coa.classification
    ORDER BY coa.code
  )
  LOOP
    IF v_rec.net_amount <> 0 THEN
      v_cogs_rows := v_cogs_rows || jsonb_build_object(
        'id', v_rec.id,
        'code', v_rec.code,
        'name', v_rec.name,
        'classification', v_rec.classification,
        'amount', v_rec.net_amount
      );
      v_total_cogs := v_total_cogs + v_rec.net_amount;
    END IF;
  END LOOP;

  v_gross_profit := v_total_revenue - v_total_cogs;
  IF v_total_revenue > 0 THEN
    v_gross_margin_pct := ROUND((v_gross_profit / v_total_revenue) * 100, 2);
  END IF;

  -- Indirect / Operating Expenses
  FOR v_rec IN (
    SELECT 
      coa.id,
      coa.code,
      coa.name,
      coa.classification,
      COALESCE(SUM(jel.debit_amount) - SUM(jel.credit_amount), 0) AS net_amount
    FROM public.chart_of_accounts coa
    LEFT JOIN public.journal_entry_lines jel ON jel.account_id = coa.id
    LEFT JOIN public.journal_entries je ON je.id = jel.journal_entry_id
      AND je.entry_date >= p_from_date 
      AND je.entry_date <= p_to_date
      AND je.status = 'posted'
      AND (p_store_id IS NULL OR je.store_id = p_store_id)
    WHERE coa.account_type = 'expense'
      AND coa.classification NOT IN ('Purchase Accounts', 'Direct Expenses')
      AND coa.is_group = false
    GROUP BY coa.id, coa.code, coa.name, coa.classification
    ORDER BY coa.code
  )
  LOOP
    IF v_rec.net_amount <> 0 THEN
      v_opex_rows := v_opex_rows || jsonb_build_object(
        'id', v_rec.id,
        'code', v_rec.code,
        'name', v_rec.name,
        'classification', v_rec.classification,
        'amount', v_rec.net_amount
      );
      v_total_opex := v_total_opex + v_rec.net_amount;
    END IF;
  END LOOP;

  v_net_profit := v_gross_profit - v_total_opex;
  IF v_total_revenue > 0 THEN
    v_net_margin_pct := ROUND((v_net_profit / v_total_revenue) * 100, 2);
  END IF;

  RETURN jsonb_build_object(
    'from_date', p_from_date,
    'to_date', p_to_date,
    'revenue', jsonb_build_object(
      'total', v_total_revenue,
      'accounts', v_revenue_rows
    ),
    'cogs', jsonb_build_object(
      'total', v_total_cogs,
      'accounts', v_cogs_rows
    ),
    'gross_profit', v_gross_profit,
    'gross_margin_pct', v_gross_margin_pct,
    'operating_expenses', jsonb_build_object(
      'total', v_total_opex,
      'accounts', v_opex_rows
    ),
    'ebitda', v_net_profit,
    'net_profit', v_net_profit,
    'net_margin_pct', v_net_margin_pct
  );
END;
$$;

-- 3. Statutory Schedule III Balance Sheet RPC
CREATE OR REPLACE FUNCTION public.get_schedule_iii_balance_sheet(
  p_as_of_date DATE DEFAULT CURRENT_DATE,
  p_store_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_rec RECORD;
  
  -- Equity and Liabilities Subtotals
  v_capital_accounts JSONB := '[]'::jsonb;
  v_capital_total NUMERIC(15,2) := 0;
  
  v_non_current_liabilities JSONB := '[]'::jsonb;
  v_non_current_liabilities_total NUMERIC(15,2) := 0;
  
  v_current_liabilities JSONB := '[]'::jsonb;
  v_current_liabilities_total NUMERIC(15,2) := 0;
  
  v_retained_earnings NUMERIC(15,2) := 0;
  v_current_period_pnl NUMERIC(15,2) := 0;
  v_total_equity_and_liabilities NUMERIC(15,2) := 0;
  
  -- Assets Subtotals
  v_fixed_assets JSONB := '[]'::jsonb;
  v_fixed_assets_total NUMERIC(15,2) := 0;
  
  v_current_assets JSONB := '[]'::jsonb;
  v_current_assets_total NUMERIC(15,2) := 0;
  
  v_total_assets NUMERIC(15,2) := 0;
  v_variance NUMERIC(15,2) := 0;
BEGIN
  -- 1. Compute dynamic Current Period P&L up to p_as_of_date
  SELECT 
    COALESCE(SUM(CASE WHEN coa.account_type = 'revenue' THEN jel.credit_amount - jel.debit_amount ELSE 0 END), 0) -
    COALESCE(SUM(CASE WHEN coa.account_type = 'expense' THEN jel.debit_amount - jel.credit_amount ELSE 0 END), 0)
  INTO v_current_period_pnl
  FROM public.chart_of_accounts coa
  JOIN public.journal_entry_lines jel ON jel.account_id = coa.id
  JOIN public.journal_entries je ON je.id = jel.journal_entry_id
  WHERE je.entry_date <= p_as_of_date
    AND je.status = 'posted'
    AND (p_store_id IS NULL OR je.store_id = p_store_id);

  -- 2. Iterate Chart of Accounts for Assets, Liabilities, and Equity
  FOR v_rec IN (
    SELECT 
      coa.id,
      coa.code,
      coa.name,
      coa.account_type,
      coa.classification,
      coa.normal_balance,
      CASE 
        WHEN coa.normal_balance = 'debit' THEN
          COALESCE(SUM(jel.debit_amount) - SUM(jel.credit_amount), 0)
        ELSE
          COALESCE(SUM(jel.credit_amount) - SUM(jel.debit_amount), 0)
      END AS balance
    FROM public.chart_of_accounts coa
    LEFT JOIN public.journal_entry_lines jel ON jel.account_id = coa.id
    LEFT JOIN public.journal_entries je ON je.id = jel.journal_entry_id
      AND je.entry_date <= p_as_of_date
      AND je.status = 'posted'
      AND (p_store_id IS NULL OR je.store_id = p_store_id)
    WHERE coa.account_type IN ('asset', 'liability', 'equity')
      AND coa.is_group = false
    GROUP BY coa.id, coa.code, coa.name, coa.account_type, coa.classification, coa.normal_balance
    ORDER BY coa.code
  )
  LOOP
    -- Assets
    IF v_rec.account_type = 'asset' THEN
      IF v_rec.classification = 'Fixed Assets' THEN
        v_fixed_assets := v_fixed_assets || jsonb_build_object(
          'id', v_rec.id, 'code', v_rec.code, 'name', v_rec.name, 'balance', v_rec.balance
        );
        v_fixed_assets_total := v_fixed_assets_total + v_rec.balance;
      ELSE
        v_current_assets := v_current_assets || jsonb_build_object(
          'id', v_rec.id, 'code', v_rec.code, 'name', v_rec.name, 'classification', v_rec.classification, 'balance', v_rec.balance
        );
        v_current_assets_total := v_current_assets_total + v_rec.balance;
      END IF;

    -- Equity & Capital
    ELSIF v_rec.account_type = 'equity' OR v_rec.classification = 'Capital Account' THEN
      IF v_rec.classification = 'Reserves & Surplus' THEN
        v_retained_earnings := v_retained_earnings + v_rec.balance;
      ELSE
        v_capital_accounts := v_capital_accounts || jsonb_build_object(
          'id', v_rec.id, 'code', v_rec.code, 'name', v_rec.name, 'balance', v_rec.balance
        );
        v_capital_total := v_capital_total + v_rec.balance;
      END IF;

    -- Liabilities
    ELSIF v_rec.account_type = 'liability' THEN
      IF v_rec.classification IN ('Loans (Liability)', 'Secured Loans', 'Unsecured Loans') THEN
        v_non_current_liabilities := v_non_current_liabilities || jsonb_build_object(
          'id', v_rec.id, 'code', v_rec.code, 'name', v_rec.name, 'balance', v_rec.balance
        );
        v_non_current_liabilities_total := v_non_current_liabilities_total + v_rec.balance;
      ELSE
        v_current_liabilities := v_current_liabilities || jsonb_build_object(
          'id', v_rec.id, 'code', v_rec.code, 'name', v_rec.name, 'classification', v_rec.classification, 'balance', v_rec.balance
        );
        v_current_liabilities_total := v_current_liabilities_total + v_rec.balance;
      END IF;
    END IF;
  END LOOP;

  v_total_assets := v_fixed_assets_total + v_current_assets_total;
  v_total_equity_and_liabilities := v_capital_total + v_retained_earnings + v_current_period_pnl + v_non_current_liabilities_total + v_current_liabilities_total;
  v_variance := v_total_assets - v_total_equity_and_liabilities;

  RETURN jsonb_build_object(
    'as_of_date', p_as_of_date,
    'equity_and_liabilities', jsonb_build_object(
      'shareholders_funds', jsonb_build_object(
        'capital_accounts', v_capital_accounts,
        'capital_total', v_capital_total,
        'retained_earnings', v_retained_earnings,
        'current_period_pnl', v_current_period_pnl,
        'total', v_capital_total + v_retained_earnings + v_current_period_pnl
      ),
      'non_current_liabilities', jsonb_build_object(
        'accounts', v_non_current_liabilities,
        'total', v_non_current_liabilities_total
      ),
      'current_liabilities', jsonb_build_object(
        'accounts', v_current_liabilities,
        'total', v_current_liabilities_total
      ),
      'total', v_total_equity_and_liabilities
    ),
    'assets', jsonb_build_object(
      'non_current_assets', jsonb_build_object(
        'fixed_assets', v_fixed_assets,
        'total', v_fixed_assets_total
      ),
      'current_assets', jsonb_build_object(
        'accounts', v_current_assets,
        'total', v_current_assets_total
      ),
      'total', v_total_assets
    ),
    'is_balanced', (ABS(v_variance) < 0.01),
    'variance', v_variance
  );
END;
$$;

-- 4. Accounts Receivable (AR) & Accounts Payable (AP) Aging Analysis RPC
CREATE OR REPLACE FUNCTION public.get_aging_analysis(
  p_type TEXT, -- 'receivables' or 'payables'
  p_as_of_date DATE DEFAULT CURRENT_DATE,
  p_store_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_entities JSONB := '[]'::jsonb;
  v_tot_outstanding NUMERIC(15,2) := 0;
  v_tot_0_30 NUMERIC(15,2) := 0;
  v_tot_31_60 NUMERIC(15,2) := 0;
  v_tot_61_90 NUMERIC(15,2) := 0;
  v_tot_90_plus NUMERIC(15,2) := 0;
  v_rec RECORD;
BEGIN
  IF p_type = 'receivables' THEN
    -- Trade Receivables Aging from sales_orders with balance_due > 0
    FOR v_rec IN (
      SELECT 
        c.id AS entity_id,
        COALESCE(c.name, so.customer_name, 'Direct Retail Customer') AS entity_name,
        COALESCE(c.phone, so.customer_phone, '-') AS phone,
        SUM(so.balance_due) AS total_balance,
        SUM(CASE WHEN (p_as_of_date - COALESCE(so.invoice_date, so.date)) <= 30 THEN so.balance_due ELSE 0 END) AS b_0_30,
        SUM(CASE WHEN (p_as_of_date - COALESCE(so.invoice_date, so.date)) BETWEEN 31 AND 60 THEN so.balance_due ELSE 0 END) AS b_31_60,
        SUM(CASE WHEN (p_as_of_date - COALESCE(so.invoice_date, so.date)) BETWEEN 61 AND 90 THEN so.balance_due ELSE 0 END) AS b_61_90,
        SUM(CASE WHEN (p_as_of_date - COALESCE(so.invoice_date, so.date)) > 90 THEN so.balance_due ELSE 0 END) AS b_90_plus,
        COUNT(so.id) AS pending_invoices_count
      FROM public.sales_orders so
      LEFT JOIN public.customers c ON c.id = so.customer_id
      WHERE so.balance_due > 0
        AND so.status != 'cancelled'
        AND COALESCE(so.invoice_date, so.date) <= p_as_of_date
        AND (p_store_id IS NULL OR so.store_id = p_store_id)
      GROUP BY c.id, COALESCE(c.name, so.customer_name, 'Direct Retail Customer'), COALESCE(c.phone, so.customer_phone, '-')
      HAVING SUM(so.balance_due) > 0
      ORDER BY total_balance DESC
    )
    LOOP
      v_tot_outstanding := v_tot_outstanding + v_rec.total_balance;
      v_tot_0_30 := v_tot_0_30 + v_rec.b_0_30;
      v_tot_31_60 := v_tot_31_60 + v_rec.b_31_60;
      v_tot_61_90 := v_tot_61_90 + v_rec.b_61_90;
      v_tot_90_plus := v_tot_90_plus + v_rec.b_90_plus;

      v_entities := v_entities || jsonb_build_object(
        'entity_id', v_rec.entity_id,
        'entity_name', v_rec.entity_name,
        'phone', v_rec.phone,
        'total_balance', v_rec.total_balance,
        'bucket_0_30', v_rec.b_0_30,
        'bucket_31_60', v_rec.b_31_60,
        'bucket_61_90', v_rec.b_61_90,
        'bucket_90_plus', v_rec.b_90_plus,
        'invoices_count', v_rec.pending_invoices_count
      );
    END LOOP;

  ELSIF p_type = 'payables' THEN
    -- Trade Payables Aging from supplier_ledger (Credits minus Debits)
    FOR v_rec IN (
      SELECT 
        s.id AS entity_id,
        s.name AS entity_name,
        COALESCE(s.phone, '-') AS phone,
        SUM(sl.credit_amount - sl.debit_amount) AS total_balance,
        SUM(CASE WHEN (p_as_of_date - sl.transaction_date) <= 30 THEN (sl.credit_amount - sl.debit_amount) ELSE 0 END) AS b_0_30,
        SUM(CASE WHEN (p_as_of_date - sl.transaction_date) BETWEEN 31 AND 60 THEN (sl.credit_amount - sl.debit_amount) ELSE 0 END) AS b_31_60,
        SUM(CASE WHEN (p_as_of_date - sl.transaction_date) BETWEEN 61 AND 90 THEN (sl.credit_amount - sl.debit_amount) ELSE 0 END) AS b_61_90,
        SUM(CASE WHEN (p_as_of_date - sl.transaction_date) > 90 THEN (sl.credit_amount - sl.debit_amount) ELSE 0 END) AS b_90_plus,
        COUNT(sl.id) AS pending_invoices_count
      FROM public.supplier_ledger sl
      JOIN public.suppliers s ON s.id = sl.supplier_id
      WHERE sl.transaction_date <= p_as_of_date
        AND (p_store_id IS NULL OR sl.store_id = p_store_id)
      GROUP BY s.id, s.name, s.phone
      HAVING SUM(sl.credit_amount - sl.debit_amount) > 0
      ORDER BY total_balance DESC
    )
    LOOP
      v_tot_outstanding := v_tot_outstanding + v_rec.total_balance;
      v_tot_0_30 := v_tot_0_30 + v_rec.b_0_30;
      v_tot_31_60 := v_tot_31_60 + v_rec.b_31_60;
      v_tot_61_90 := v_tot_61_90 + v_rec.b_61_90;
      v_tot_90_plus := v_tot_90_plus + v_rec.b_90_plus;

      v_entities := v_entities || jsonb_build_object(
        'entity_id', v_rec.entity_id,
        'entity_name', v_rec.entity_name,
        'phone', v_rec.phone,
        'total_balance', v_rec.total_balance,
        'bucket_0_30', v_rec.b_0_30,
        'bucket_31_60', v_rec.b_31_60,
        'bucket_61_90', v_rec.b_61_90,
        'bucket_90_plus', v_rec.b_90_plus,
        'invoices_count', v_rec.pending_invoices_count
      );
    END LOOP;
  ELSE
    RAISE EXCEPTION 'Invalid aging type: %. Must be "receivables" or "payables"', p_type;
  END IF;

  RETURN jsonb_build_object(
    'type', p_type,
    'as_of_date', p_as_of_date,
    'summary', jsonb_build_object(
      'total_outstanding', v_tot_outstanding,
      'bucket_0_30', v_tot_0_30,
      'bucket_31_60', v_tot_31_60,
      'bucket_61_90', v_tot_61_90,
      'bucket_90_plus', v_tot_90_plus
    ),
    'entities', v_entities
  );
END;
$$;

-- 5. Bank Reconciliation Statement (BRS) RPC
CREATE OR REPLACE FUNCTION public.get_bank_reconciliation_statement(
  p_bank_account_id UUID,
  p_as_of_date DATE DEFAULT CURRENT_DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_bank RECORD;
  v_book_balance NUMERIC(15,2) := 0;
  v_unreconciled_deposits NUMERIC(15,2) := 0;
  v_unreconciled_withdrawals NUMERIC(15,2) := 0;
  v_estimated_statement_balance NUMERIC(15,2) := 0;
  v_transactions JSONB := '[]'::jsonb;
  v_tx RECORD;
BEGIN
  -- Get Bank Details
  SELECT id, account_name, account_number, bank_name, current_balance
  INTO v_bank
  FROM public.bank_accounts
  WHERE id = p_bank_account_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Bank account not found: %', p_bank_account_id;
  END IF;

  v_book_balance := COALESCE(v_bank.current_balance, 0);

  -- Fetch payments for this bank up to p_as_of_date
  FOR v_tx IN (
    SELECT 
      p.id,
      p.date,
      p.type,
      p.amount,
      p.payment_method,
      p.transaction_reference,
      p.cheque_number,
      p.cheque_date,
      p.description,
      p.cleared_at,
      p.payment_status
    FROM public.payments p
    WHERE p.bank_account_id = p_bank_account_id
      AND p.date <= p_as_of_date
      AND p.payment_status = 'completed'
      AND p.cancelled_at IS NULL
    ORDER BY p.date DESC, p.created_at DESC
  )
  LOOP
    IF v_tx.cleared_at IS NULL THEN
      IF v_tx.type = 'Receipt' THEN
        v_unreconciled_deposits := v_unreconciled_deposits + v_tx.amount;
      ELSIF v_tx.type = 'Payment' THEN
        v_unreconciled_withdrawals := v_unreconciled_withdrawals + v_tx.amount;
      END IF;
    END IF;

    v_transactions := v_transactions || jsonb_build_object(
      'id', v_tx.id,
      'date', v_tx.date,
      'type', v_tx.type,
      'amount', v_tx.amount,
      'payment_method', v_tx.payment_method,
      'transaction_reference', v_tx.transaction_reference,
      'cheque_number', v_tx.cheque_number,
      'description', v_tx.description,
      'cleared_at', v_tx.cleared_at,
      'is_reconciled', (v_tx.cleared_at IS NOT NULL)
    );
  END LOOP;

  -- BRS Formula:
  -- Balance as per Bank Statement = Balance as per Books + Cheques Issued but not Cleared (Withdrawals) - Cheques Deposited but not Cleared (Deposits)
  v_estimated_statement_balance := v_book_balance + v_unreconciled_withdrawals - v_unreconciled_deposits;

  RETURN jsonb_build_object(
    'bank_account', jsonb_build_object(
      'id', v_bank.id,
      'account_name', v_bank.account_name,
      'account_number', v_bank.account_number,
      'bank_name', v_bank.bank_name
    ),
    'as_of_date', p_as_of_date,
    'book_balance', v_book_balance,
    'unreconciled_withdrawals', v_unreconciled_withdrawals,
    'unreconciled_deposits', v_unreconciled_deposits,
    'estimated_statement_balance', v_estimated_statement_balance,
    'transactions', v_transactions
  );
END;
$$;

-- 6. Helper RPC to toggle cleared_at for Bank Reconciliation
CREATE OR REPLACE FUNCTION public.reconcile_bank_transaction(
  p_payment_id UUID,
  p_cleared_at TIMESTAMPTZ DEFAULT now()
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE public.payments
  SET cleared_at = p_cleared_at
  WHERE id = p_payment_id;

  RETURN FOUND;
END;
$$;
