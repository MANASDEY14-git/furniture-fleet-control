-- Challan numbers are built as <godown_code>/<prefix>/<FY>/<sequence>, with the sequence
-- kept per (source store, financial year). Two godowns sharing a godown_code would
-- therefore generate identical challan numbers and the second dispatch would fail on
-- stock_transfers_challan_number_key. Make the godown code unique.
DO $$
DECLARE v_dupes text;
BEGIN
  SELECT string_agg(godown_code, ', ') INTO v_dupes
  FROM (SELECT godown_code FROM public.store_transfer_settings GROUP BY godown_code HAVING count(*) > 1) d;
  IF v_dupes IS NOT NULL THEN
    RAISE EXCEPTION 'Duplicate godown codes must be made unique before this migration: %', v_dupes;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS store_transfer_settings_godown_code_key
  ON public.store_transfer_settings (godown_code);
