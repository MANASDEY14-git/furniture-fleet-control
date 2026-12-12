REVOKE ALL ON public.supplier_orders FROM authenticated;
GRANT SELECT, INSERT ON public.supplier_orders TO authenticated;
GRANT UPDATE (status) ON public.supplier_orders TO authenticated;
GRANT ALL ON public.supplier_orders TO service_role;

REVOKE ALL ON public.supplier_order_lines FROM authenticated;
GRANT SELECT, INSERT ON public.supplier_order_lines TO authenticated;
GRANT ALL ON public.supplier_order_lines TO service_role;

CREATE POLICY "Store members can create supplier orders" ON public.supplier_orders
  FOR INSERT TO authenticated WITH CHECK (public.user_has_store_access(store_id));
CREATE POLICY "Store members can change supplier order status" ON public.supplier_orders
  FOR UPDATE TO authenticated USING (public.user_has_store_access(store_id))
  WITH CHECK (public.user_has_store_access(store_id));
CREATE POLICY "Store members can add lines to draft supplier orders" ON public.supplier_order_lines
  FOR INSERT TO authenticated WITH CHECK (
    public.user_has_store_access(store_id)
    AND EXISTS (
      SELECT 1 FROM public.supplier_orders so
      WHERE so.id = supplier_order_id AND so.store_id = store_id AND so.status = 'draft'
    )
  );

CREATE OR REPLACE FUNCTION public.create_supplier_order(
  p_store_id uuid,
  p_supplier_id uuid,
  p_order_date date,
  p_expected_date date,
  p_supplier_reference text,
  p_notes text,
  p_lines jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_order_id uuid := gen_random_uuid();
  v_order_number text := 'PO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_line jsonb;
  v_line_type text;
  v_item_id uuid;
  v_material_id uuid;
  v_variant_id uuid;
  v_quantity numeric;
  v_unit_cost numeric;
  v_entity_store_id uuid;
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL OR NOT public.user_has_store_access(p_store_id) THEN
    RAISE EXCEPTION 'You do not have access to this store';
  END IF;
  IF p_supplier_id IS NULL THEN
    RAISE EXCEPTION 'Select a valid supplier';
  END IF;
  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lines) = 0 THEN
    RAISE EXCEPTION 'Add at least one supplier-order line';
  END IF;

  INSERT INTO public.supplier_orders (
    id, store_id, supplier_id, order_number, order_date, expected_date,
    supplier_reference, notes, created_by
  ) VALUES (
    v_order_id, p_store_id, p_supplier_id, v_order_number,
    COALESCE(p_order_date, CURRENT_DATE), p_expected_date,
    NULLIF(btrim(p_supplier_reference), ''), NULLIF(btrim(p_notes), ''), v_user_id
  );

  FOR v_line IN SELECT value FROM jsonb_array_elements(p_lines)
  LOOP
    v_line_type := v_line->>'line_type';
    v_quantity := NULLIF(v_line->>'quantity_ordered', '')::numeric;
    v_unit_cost := COALESCE(NULLIF(v_line->>'unit_cost', '')::numeric, 0);
    v_item_id := NULLIF(v_line->>'item_id', '')::uuid;
    v_material_id := NULLIF(v_line->>'material_id', '')::uuid;
    v_variant_id := NULLIF(v_line->>'variant_id', '')::uuid;

    IF v_quantity IS NULL OR v_quantity <= 0 OR v_unit_cost < 0 THEN
      RAISE EXCEPTION 'Each line needs a positive quantity and a non-negative unit cost';
    END IF;
    IF v_line_type = 'finished_item' AND v_item_id IS NOT NULL AND v_material_id IS NULL THEN
      SELECT i.store_id INTO v_entity_store_id FROM public.items i WHERE i.id = v_item_id;
      IF NOT FOUND OR (v_entity_store_id IS NOT NULL AND v_entity_store_id <> p_store_id) THEN
        RAISE EXCEPTION 'The selected finished item is not available to this store';
      END IF;
      IF v_variant_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.item_variants iv WHERE iv.id = v_variant_id AND iv.parent_item_id = v_item_id
      ) THEN
        RAISE EXCEPTION 'The selected variant does not belong to this item';
      END IF;
    ELSIF v_line_type = 'material' AND v_material_id IS NOT NULL AND v_item_id IS NULL AND v_variant_id IS NULL THEN
      SELECT m.store_id INTO v_entity_store_id FROM public.materials m WHERE m.id = v_material_id;
      IF NOT FOUND OR (v_entity_store_id IS NOT NULL AND v_entity_store_id <> p_store_id) THEN
        RAISE EXCEPTION 'The selected material is not available to this store';
      END IF;
    ELSE
      RAISE EXCEPTION 'Each line must contain one valid finished item or material';
    END IF;

    INSERT INTO public.supplier_order_lines (
      supplier_order_id, store_id, line_type, item_id, material_id,
      variant_id, quantity_ordered, unit_cost
    ) VALUES (
      v_order_id, p_store_id, v_line_type, v_item_id, v_material_id,
      v_variant_id, v_quantity, v_unit_cost
    );
  END LOOP;

  RETURN jsonb_build_object('id', v_order_id, 'order_number', v_order_number);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_supplier_order_status(p_order_id uuid, p_status text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_store_id uuid;
  v_current_status text;
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sign in is required';
  END IF;
  SELECT so.store_id, so.status INTO v_store_id, v_current_status
  FROM public.supplier_orders so WHERE so.id = p_order_id FOR UPDATE;
  IF NOT FOUND OR NOT public.user_has_store_access(v_store_id) THEN
    RAISE EXCEPTION 'Supplier order not found or access denied';
  END IF;

  IF p_status = 'ordered' AND v_current_status = 'draft' THEN
    UPDATE public.supplier_orders SET status = 'ordered' WHERE id = p_order_id;
  ELSIF p_status = 'cancelled' AND v_current_status IN ('draft', 'ordered', 'partially_received') THEN
    UPDATE public.supplier_orders SET status = 'cancelled' WHERE id = p_order_id;
  ELSIF p_status = v_current_status THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'This supplier-order status change is not allowed';
  END IF;
  RETURN jsonb_build_object('id', p_order_id, 'status', CASE WHEN p_status = v_current_status THEN v_current_status ELSE p_status END);
END;
$$;
REVOKE ALL ON FUNCTION public.create_supplier_order(uuid, uuid, date, date, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_supplier_order(uuid, uuid, date, date, text, text, jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.set_supplier_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_supplier_order_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_supplier_order_line()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_entity_store_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.supplier_orders so
    WHERE so.id = NEW.supplier_order_id AND so.store_id = NEW.store_id AND so.status = 'draft'
  ) THEN
    RAISE EXCEPTION 'Supplier-order lines can only be added to a draft in the same store';
  END IF;
  IF NEW.line_type = 'finished_item' THEN
    SELECT i.store_id INTO v_entity_store_id FROM public.items i WHERE i.id = NEW.item_id;
    IF NOT FOUND OR (v_entity_store_id IS NOT NULL AND v_entity_store_id <> NEW.store_id) THEN
      RAISE EXCEPTION 'The selected finished item is not available to this store';
    END IF;
    IF NEW.variant_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.item_variants iv WHERE iv.id = NEW.variant_id AND iv.parent_item_id = NEW.item_id
    ) THEN
      RAISE EXCEPTION 'The selected variant does not belong to this item';
    END IF;
  ELSE
    SELECT m.store_id INTO v_entity_store_id FROM public.materials m WHERE m.id = NEW.material_id;
    IF NOT FOUND OR (v_entity_store_id IS NOT NULL AND v_entity_store_id <> NEW.store_id) THEN
      RAISE EXCEPTION 'The selected material is not available to this store';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_supplier_order_line() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_supplier_order_line() TO service_role;
CREATE TRIGGER validate_supplier_order_line_before_write
  BEFORE INSERT OR UPDATE ON public.supplier_order_lines
  FOR EACH ROW EXECUTE FUNCTION public.validate_supplier_order_line();

CREATE OR REPLACE FUNCTION public.validate_supplier_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_has_receipts boolean;
  v_all_received boolean;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;
  IF NEW.status = 'ordered' AND OLD.status = 'draft' THEN
    RETURN NEW;
  ELSIF NEW.status = 'cancelled' AND OLD.status IN ('draft', 'ordered', 'partially_received') THEN
    RETURN NEW;
  ELSIF NEW.status IN ('partially_received', 'received') AND OLD.status IN ('ordered', 'partially_received', 'received') THEN
    SELECT count(*) > 0,
      COALESCE(bool_and(progress.received_quantity >= progress.quantity_ordered), false)
    INTO v_has_receipts, v_all_received
    FROM (
      SELECT l.quantity_ordered,
        COALESCE((SELECT sum(p.quantity) FROM public.purchases p
                  WHERE p.supplier_order_line_id = l.id AND p.status IS DISTINCT FROM 'cancelled'), 0)
        + COALESCE((SELECT sum(mp.quantity) FROM public.material_purchases mp
                    WHERE mp.supplier_order_line_id = l.id), 0) AS received_quantity
      FROM public.supplier_order_lines l WHERE l.supplier_order_id = NEW.id
    ) progress;
    IF NEW.status = 'received' AND v_has_receipts AND v_all_received THEN
      RETURN NEW;
    ELSIF NEW.status = 'partially_received' AND v_has_receipts AND NOT v_all_received
      AND EXISTS (
        SELECT 1 FROM public.supplier_order_lines l
        WHERE l.supplier_order_id = NEW.id AND (
          EXISTS (SELECT 1 FROM public.purchases p WHERE p.supplier_order_line_id = l.id AND p.status IS DISTINCT FROM 'cancelled')
          OR EXISTS (SELECT 1 FROM public.material_purchases mp WHERE mp.supplier_order_line_id = l.id)
        )
      ) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'This supplier-order status change is not allowed';
END;
$$;
REVOKE ALL ON FUNCTION public.validate_supplier_order_status_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_supplier_order_status_change() TO service_role;
CREATE TRIGGER validate_supplier_order_status_before_update
  BEFORE UPDATE OF status ON public.supplier_orders
  FOR EACH ROW EXECUTE FUNCTION public.validate_supplier_order_status_change();

CREATE INDEX supplier_order_lines_item_id_idx ON public.supplier_order_lines (item_id);