-- Migration: 20261202195000_payment_reference_and_metadata_edit.sql
-- Goal:
-- 1. Allow optional advance transaction reference & payment description when creating a sales order directly
-- 2. Add safe RPC `update_payment_metadata` so users can add/edit description, transaction_reference, and notes later
--    without ever modifying immutable financial fields (amount, date, type, payment_method, bank_account_id).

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
  _round_off numeric DEFAULT 0,
  _advance_transaction_reference text DEFAULT NULL::text,
  _advance_description text DEFAULT NULL::text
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
      payment_method, bank_account_id,
      transaction_reference
    ) VALUES (
      new_order_id,
      _store_id,
      _advance_paid,
      'Receipt',
      CAST(_date AS DATE),
      COALESCE(NULLIF(BTRIM(_advance_description), ''), 'Advance payment for order ' || v_effective_order_number),
      'sales_order',
      CAST(_advance_payment_method AS payment_method_type),
      _advance_bank_account_id,
      NULLIF(BTRIM(_advance_transaction_reference), '')
    );
  END IF;

  RETURN new_order_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_sales_order_with_secondary_phone(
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
  _customer_phone_2 text DEFAULT NULL::text,
  _round_off numeric DEFAULT 0,
  _advance_transaction_reference text DEFAULT NULL::text,
  _advance_description text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  new_order_id uuid;
BEGIN
  new_order_id := public.create_sales_order_secure(
    _order_number,
    _store_id,
    _supplier_id,
    _date,
    _customer_name,
    _customer_phone,
    _customer_address,
    _delivery_date,
    _delivery_status,
    _advance_paid,
    _description,
    _total_amount,
    _items,
    _customizations,
    _customer_id,
    _document_type,
    _salesperson_name,
    _advance_payment_method,
    _advance_bank_account_id,
    COALESCE(_round_off, 0),
    _advance_transaction_reference,
    _advance_description
  );

  UPDATE public.sales_orders
  SET customer_phone_2 = NULLIF(BTRIM(_customer_phone_2), '')
  WHERE id = new_order_id;

  RETURN new_order_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_payment_metadata(
  p_payment_id uuid,
  p_description text DEFAULT NULL::text,
  p_transaction_reference text DEFAULT NULL::text,
  p_notes text DEFAULT NULL::text
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_store_id uuid;
  v_updated public.payments;
BEGIN
  SELECT store_id INTO v_store_id
  FROM public.payments
  WHERE id = p_payment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found: %', p_payment_id;
  END IF;

  IF NOT public.user_has_store_access(v_store_id) THEN
    RAISE EXCEPTION 'Access denied: no store access';
  END IF;

  UPDATE public.payments
  SET
    description = CASE WHEN p_description IS NULL THEN description ELSE NULLIF(BTRIM(p_description), '') END,
    transaction_reference = CASE WHEN p_transaction_reference IS NULL THEN transaction_reference ELSE NULLIF(BTRIM(p_transaction_reference), '') END,
    notes = CASE WHEN p_notes IS NULL THEN notes ELSE NULLIF(BTRIM(p_notes), '') END
  WHERE id = p_payment_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.update_payment_metadata(uuid, text, text, text) TO authenticated, service_role;
