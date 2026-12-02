-- ==============================================================================
-- Migration: 20261202123000_security_hardening_gl_and_tally_rpcs.sql
-- Description:
--   1. Remove overly permissive USING (true) RLS policies re-introduced on
--      chart_of_accounts, journal_entries, journal_entry_lines, and invoice_sequences.
--   2. Restrict EXECUTE on Tally/financial SECURITY DEFINER RPCs from anon/PUBLIC.
--   3. Enforce finance-role and store-access guards inside all 6 Tally/financial RPCs.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Drop overly permissive General Ledger & Invoice Sequence policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow read access to chart_of_accounts" ON public.chart_of_accounts;
DROP POLICY IF EXISTS "Allow write to chart_of_accounts" ON public.chart_of_accounts;

DROP POLICY IF EXISTS "Allow read access to journal_entries" ON public.journal_entries;
DROP POLICY IF EXISTS "Allow write to journal_entries" ON public.journal_entries;
DROP POLICY IF EXISTS "Store members can read their journal entries" ON public.journal_entries;
CREATE POLICY "Store members can read their journal entries"
  ON public.journal_entries FOR SELECT TO authenticated
  USING (store_id IS NOT NULL AND public.user_has_store_access(store_id));

DROP POLICY IF EXISTS "Allow read access to journal_entry_lines" ON public.journal_entry_lines;
DROP POLICY IF EXISTS "Allow write to journal_entry_lines" ON public.journal_entry_lines;
DROP POLICY IF EXISTS "Store members can read their journal entry lines" ON public.journal_entry_lines;
CREATE POLICY "Store members can read their journal entry lines"
  ON public.journal_entry_lines FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.journal_entries je
    WHERE je.id = journal_entry_id
      AND je.store_id IS NOT NULL
      AND public.user_has_store_access(je.store_id)
  ));

DROP POLICY IF EXISTS "Allow authenticated read and manage invoice_sequences" ON public.invoice_sequences;
DROP POLICY IF EXISTS "Store members can read invoice sequences" ON public.invoice_sequences;
CREATE POLICY "Store members can read invoice sequences"
  ON public.invoice_sequences FOR SELECT TO authenticated
  USING (store_id IS NOT NULL AND public.user_has_store_access(store_id));

-- ------------------------------------------------------------------------------
-- 2. Shared Finance + Store Access Guard Helper
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assert_finance_store_access(p_store_id UUID DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF session_user = 'postgres' OR COALESCE(auth.role(), '') = 'service_role' THEN
    RETURN;
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'manager'::public.app_role)
    OR public.has_role(auth.uid(), 'accountant'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Financial role access required';
  END IF;

  IF p_store_id IS NULL THEN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'A store is required';
    END IF;
  ELSIF NOT public.user_has_store_access(p_store_id) THEN
    RAISE EXCEPTION 'Access denied for this store';
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.assert_finance_store_access(UUID) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.assert_finance_store_access(UUID) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 3. Restrict EXECUTE on Tally/Financial SECURITY DEFINER RPCs from anon/PUBLIC
-- ------------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.get_ledger_account_statement(UUID, DATE, DATE, UUID) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_ledger_account_statement(UUID, DATE, DATE, UUID) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_schedule_iii_profit_and_loss(DATE, DATE, UUID) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_schedule_iii_profit_and_loss(DATE, DATE, UUID) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_schedule_iii_balance_sheet(DATE, UUID) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_schedule_iii_balance_sheet(DATE, UUID) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_aging_analysis(TEXT, DATE, UUID) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_aging_analysis(TEXT, DATE, UUID) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_bank_reconciliation_statement(UUID, DATE) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bank_reconciliation_statement(UUID, DATE) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.reconcile_bank_transaction(UUID, TIMESTAMPTZ) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.reconcile_bank_transaction(UUID, TIMESTAMPTZ) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 4. Inject store + finance-role guards into all 6 Tally/Financial RPCs
-- ------------------------------------------------------------------------------
DO $guard_tally_store_rpcs$
DECLARE
  r record;
  v_definition text;
  v_guard text := '  PERFORM public.assert_finance_store_access(p_store_id);' || chr(10);
  v_start integer;
  v_after integer;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY (ARRAY[
        'get_ledger_account_statement',
        'get_schedule_iii_profit_and_loss',
        'get_schedule_iii_balance_sheet',
        'get_aging_analysis'
      ])
  LOOP
    v_definition := pg_get_functiondef(r.oid);
    IF position('assert_finance_store_access' IN v_definition) = 0 THEN
      v_start := strpos(v_definition, chr(13) || chr(10) || 'BEGIN' || chr(13) || chr(10));
      IF v_start > 0 THEN
        v_after := v_start + length(chr(13) || chr(10) || 'BEGIN' || chr(13) || chr(10)) - 1;
      ELSE
        v_start := strpos(v_definition, chr(10) || 'BEGIN' || chr(10));
        IF v_start = 0 THEN
          RAISE EXCEPTION 'Could not add finance store guard to %', r.proname;
        END IF;
        v_after := v_start + length(chr(10) || 'BEGIN' || chr(10)) - 1;
      END IF;
      v_definition := substr(v_definition, 1, v_after) || v_guard || substr(v_definition, v_after + 1);
      EXECUTE v_definition;
    END IF;
  END LOOP;
END;
$guard_tally_store_rpcs$;

DO $guard_bank_reconcile_rpcs$
DECLARE
  v_oid oid;
  v_definition text;
  v_brs_guard text := '  PERFORM public.assert_finance_store_access((SELECT store_id FROM public.bank_accounts WHERE id = p_bank_account_id));' || chr(10);
  v_rec_guard text := '  PERFORM public.assert_finance_store_access((SELECT store_id FROM public.payments WHERE id = p_payment_id));' || chr(10);
  v_start integer;
  v_after integer;
BEGIN
  SELECT p.oid INTO v_oid
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'get_bank_reconciliation_statement'
  LIMIT 1;

  IF v_oid IS NOT NULL THEN
    v_definition := pg_get_functiondef(v_oid);
    IF position('assert_finance_store_access' IN v_definition) = 0 THEN
      v_start := strpos(v_definition, chr(13) || chr(10) || 'BEGIN' || chr(13) || chr(10));
      IF v_start > 0 THEN
        v_after := v_start + length(chr(13) || chr(10) || 'BEGIN' || chr(13) || chr(10)) - 1;
      ELSE
        v_start := strpos(v_definition, chr(10) || 'BEGIN' || chr(10));
        IF v_start = 0 THEN RAISE EXCEPTION 'Could not add guard to get_bank_reconciliation_statement'; END IF;
        v_after := v_start + length(chr(10) || 'BEGIN' || chr(10)) - 1;
      END IF;
      v_definition := substr(v_definition, 1, v_after) || v_brs_guard || substr(v_definition, v_after + 1);
      EXECUTE v_definition;
    END IF;
  END IF;

  SELECT p.oid INTO v_oid
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'reconcile_bank_transaction'
  LIMIT 1;

  IF v_oid IS NOT NULL THEN
    v_definition := pg_get_functiondef(v_oid);
    IF position('assert_finance_store_access' IN v_definition) = 0 THEN
      v_start := strpos(v_definition, chr(13) || chr(10) || 'BEGIN' || chr(13) || chr(10));
      IF v_start > 0 THEN
        v_after := v_start + length(chr(13) || chr(10) || 'BEGIN' || chr(13) || chr(10)) - 1;
      ELSE
        v_start := strpos(v_definition, chr(10) || 'BEGIN' || chr(10));
        IF v_start = 0 THEN RAISE EXCEPTION 'Could not add guard to reconcile_bank_transaction'; END IF;
        v_after := v_start + length(chr(10) || 'BEGIN' || chr(10)) - 1;
      END IF;
      v_definition := substr(v_definition, 1, v_after) || v_rec_guard || substr(v_definition, v_after + 1);
      EXECUTE v_definition;
    END IF;
  END IF;
END;
$guard_bank_reconcile_rpcs$;
