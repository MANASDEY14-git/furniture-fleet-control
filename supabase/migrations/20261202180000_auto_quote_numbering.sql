-- ==============================================================================
-- Migration: 20261202180000_auto_quote_numbering.sql
-- Description:
--   1. Add per-store quote_sequences table with store-scoped RLS.
--   2. Add quote_number column on sales_orders to preserve QT-XXXX after conversion.
--   3. Add atomic, store-authorized generate_quote_number(p_store_id) RPC.
--   4. Update create_sales_order_secure to auto-generate QT-XXXX for quotes.
--   5. Update convert_quote_to_order to accept an optional physical order number
--      while preserving quote_number and preventing duplicate order numbers.
-- ==============================================================================

-- 1. Per-store quote sequence table
CREATE TABLE IF NOT EXISTS public.quote_sequences (
  store_id UUID PRIMARY KEY REFERENCES public.stores(id) ON DELETE CASCADE,
  last_sequence INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.quote_sequences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Store members can read quote sequences" ON public.quote_sequences;
CREATE POLICY "Store members can read quote sequences"
  ON public.quote_sequences FOR SELECT TO authenticated
  USING (store_id IS NOT NULL AND public.user_has_store_access(store_id));

-- 2. Preserve original quote number on sales_orders after conversion
ALTER TABLE public.sales_orders
  ADD COLUMN IF NOT EXISTS quote_number TEXT;

-- 3. Atomic Quote Number Generator (QT-0001, QT-0002, ...)
CREATE OR REPLACE FUNCTION public.generate_quote_number(p_store_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_next_val INT;
BEGIN
  IF p_store_id IS NULL THEN
    RAISE EXCEPTION 'Store ID is required to generate quote number';
  END IF;

  IF session_user <> 'postgres' AND COALESCE(auth.role(), '') <> 'service_role' THEN
    IF auth.uid() IS NULL OR NOT public.user_has_store_access(p_store_id) THEN
      RAISE EXCEPTION 'Access denied: no store access';
    END IF;
  END IF;

  INSERT INTO public.quote_sequences (store_id, last_sequence, updated_at)
  VALUES (p_store_id, 1, NOW())
  ON CONFLICT (store_id)
  DO UPDATE SET
    last_sequence = public.quote_sequences.last_sequence + 1,
    updated_at = NOW()
  RETURNING last_sequence INTO v_next_val;

  RETURN 'QT-' || LPAD(v_next_val::TEXT, 4, '0');
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.generate_quote_number(UUID) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_quote_number(UUID) TO authenticated, service_role;

-- 4. Update create_sales_order_secure (20 params) to auto-generate quote numbers
CREATE OR REPLACE FUNCTION public.create_sales_order_secure(
  _order_number text,
  _store_id uuid,
  _supplier_id uuid DEFAULT NULL::uuid,
  _date text DEFAULT NULL::text,
  _customer_name text DEFAULT NULL::text,
  _customer_phone text DEFAULT NULL::text,
  _customer_address text DEFAULT NULL::text,
  _delivery_date text DEFAULT NULL::text,
  _delivery_status text DEFAULT 'Pending'::text,
  _advance_paid numeric DEFAULT 0,
  _description text DEFAULT NULL::text,
  _total_amount numeric DEFAULT 0,
  _items jsonb DEFAULT '[]'::jsonb,
  _customizations jsonb DEFAULT '[]'::jsonb,
  _customer_id uuid DEFAULT NULL::uuid,
  _document_type text DEFAULT 'order'::text,
  _salesperson_name text DEFAULT NULL::text,
  _advance_payment_method text DEFAULT 'cash'::text,
  _advance_bank_account_id uuid DEFAULT NULL::uuid,
  _round_off numeric DEFAULT 0
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  new_order_id uuid;
  item_record jsonb;
  customization_record jsonb;
  _status text;
  v_effective_order_number text;
BEGIN
  IF NOT public.user_has_store_access(_store_id) THEN
    RAISE EXCEPTION 'Access denied: no store access';
  END IF;

  -- Validate mandatory bank account for non-cash advance payment
  IF _document_type = 'order' AND _advance_paid > 0 AND _advance_payment_method <> 'cash' AND _advance_bank_account_id IS NULL THEN
    RAISE EXCEPTION 'A valid bank account is mandatory for non-cash (%) advance payments.', _advance_payment_method;
  END IF;

  v_effective_order_number := NULLIF(BTRIM(_order_number), '');

  IF _document_type = 'quote' THEN
    _status := 'draft';
    IF v_effective_order_number IS NULL THEN
      v_effective_order_number := public.generate_quote_number(_store_id);
    END IF;
  ELSE
    _status := 'pending';
    IF v_effective_order_number IS NULL THEN
      RAISE EXCEPTION 'Order number is required';
    END IF;
  END IF;

  INSERT INTO public.sales_orders (
    order_number, quote_number, store_id, supplier_id, date,
    customer_name, customer_phone, customer_address, salesperson_name,
    delivery_date, delivery_status, advance_paid,
    description, total_amount, round_off, customer_id,
    document_type, status, stock_deducted, bom_processed
  ) VALUES (
    v_effective_order_number,
    CASE WHEN _document_type = 'quote' THEN v_effective_order_number ELSE NULL END,
    _store_id,
    _supplier_id,
    CAST(_date AS DATE),
    _customer_name,
    _customer_phone,
    _customer_address,
    _salesperson_name,
    CASE WHEN _delivery_date IS NOT NULL THEN CAST(_delivery_date AS DATE) ELSE NULL END,
    _delivery_status,
    CASE WHEN _document_type = 'quote' THEN 0 ELSE _advance_paid END,
    _description,
    _total_amount,
    COALESCE(_round_off, 0),
    _customer_id,
    _document_type,
    _status,
    false,
    false
  ) RETURNING id INTO new_order_id;

  FOR customization_record IN SELECT * FROM jsonb_array_elements(_customizations)
  LOOP
    INSERT INTO public.sales_customizations (
      sale_id, bom_component_id, selected_material_id,
      selected_option_name, quantity_used
    ) VALUES (
      new_order_id,
      (customization_record->>'bom_component_id')::uuid,
      (customization_record->>'selected_material_id')::uuid,
      customization_record->>'selected_option_name',
      (customization_record->>'quantity_used')::numeric
    );
  END LOOP;

  FOR item_record IN SELECT * FROM jsonb_array_elements(_items)
  LOOP
    INSERT INTO public.sales_order_items (
      order_id, item_id, item_name, variant_id,
      supplier_id, quantity, unit_price, total_price
    ) VALUES (
      new_order_id,
      (item_record->>'item_id')::uuid,
      item_record->>'item_name',
      (item_record->>'variant_id')::uuid,
      (item_record->>'supplier_id')::uuid,
      (item_record->>'quantity')::integer,
      (item_record->>'unit_price')::numeric,
      (item_record->>'total_price')::numeric
    );
  END LOOP;

  IF _document_type = 'order' AND _advance_paid > 0 THEN
    INSERT INTO public.payments (
      sale_id, store_id, amount, type, date,
      description, reference_type,
      payment_method, bank_account_id
    ) VALUES (
      new_order_id,
      _store_id,
      _advance_paid,
      'Receipt',
      CAST(_date AS DATE),
      'Advance payment for order ' || v_effective_order_number,
      'sales_order',
      CAST(_advance_payment_method AS payment_method_type),
      _advance_bank_account_id
    );
  END IF;

  RETURN new_order_id;
END;
$function$;

-- 5. Update convert_quote_to_order to accept optional physical order number
DROP FUNCTION IF EXISTS public.convert_quote_to_order(uuid);
DROP FUNCTION IF EXISTS public.convert_quote_to_order(uuid, text);

CREATE OR REPLACE FUNCTION public.convert_quote_to_order(
  _order_id uuid,
  _new_order_number text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  _doc_type text;
  _store_id uuid;
  _quote_status text;
  v_clean_order_number text;
BEGIN
  SELECT document_type, store_id, quote_status INTO _doc_type, _store_id, _quote_status
  FROM public.sales_orders
  WHERE id = _order_id;

  IF _doc_type IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF _doc_type != 'quote' THEN
    RAISE EXCEPTION 'Only quotes can be converted to orders';
  END IF;

  IF COALESCE(_quote_status, 'draft') != 'accepted' THEN
    RAISE EXCEPTION 'Only accepted quotes can be converted to orders. Current status: %', COALESCE(_quote_status, 'draft');
  END IF;

  IF NOT public.user_has_store_access(_store_id) THEN
    RAISE EXCEPTION 'Access denied: no store access';
  END IF;

  v_clean_order_number := NULLIF(BTRIM(_new_order_number), '');

  IF v_clean_order_number IS NOT NULL THEN
    IF EXISTS (
      SELECT 1
      FROM public.sales_orders
      WHERE store_id = _store_id
        AND id <> _order_id
        AND order_number = v_clean_order_number
        AND COALESCE(status, '') <> 'cancelled'
    ) THEN
      RAISE EXCEPTION 'Order number % already exists in this store', v_clean_order_number;
    END IF;
  END IF;

  UPDATE public.sales_orders
  SET
    quote_number = COALESCE(quote_number, order_number),
    order_number = COALESCE(v_clean_order_number, order_number),
    document_type = 'order',
    status = 'confirmed',
    stock_deducted = false,
    bom_processed = false,
    updated_at = now()
  WHERE id = _order_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.convert_quote_to_order(uuid, text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.convert_quote_to_order(uuid, text) TO authenticated, service_role;
