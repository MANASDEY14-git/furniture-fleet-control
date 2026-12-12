CREATE TABLE public.supplier_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  order_number text NOT NULL UNIQUE,
  order_date date NOT NULL DEFAULT CURRENT_DATE,
  expected_date date,
  supplier_reference text,
  notes text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ordered', 'partially_received', 'received', 'cancelled')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.supplier_orders TO authenticated;
GRANT ALL ON public.supplier_orders TO service_role;
ALTER TABLE public.supplier_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Store members can view supplier orders" ON public.supplier_orders
  FOR SELECT TO authenticated USING (public.user_has_store_access(store_id));

CREATE TABLE public.supplier_order_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_order_id uuid NOT NULL REFERENCES public.supplier_orders(id) ON DELETE RESTRICT,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
  line_type text NOT NULL CHECK (line_type IN ('finished_item', 'material')),
  item_id uuid REFERENCES public.items(id) ON DELETE RESTRICT,
  material_id uuid REFERENCES public.materials(id) ON DELETE RESTRICT,
  variant_id uuid REFERENCES public.item_variants(id) ON DELETE RESTRICT,
  quantity_ordered numeric(12,2) NOT NULL CHECK (quantity_ordered > 0),
  unit_cost numeric(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT supplier_order_line_entity_kind CHECK (
    (line_type = 'finished_item' AND item_id IS NOT NULL AND material_id IS NULL)
    OR (line_type = 'material' AND material_id IS NOT NULL AND item_id IS NULL AND variant_id IS NULL)
  )
);
GRANT SELECT ON public.supplier_order_lines TO authenticated;
GRANT ALL ON public.supplier_order_lines TO service_role;
ALTER TABLE public.supplier_order_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Store members can view supplier order lines" ON public.supplier_order_lines
  FOR SELECT TO authenticated USING (public.user_has_store_access(store_id));

ALTER TABLE public.purchases
  ADD COLUMN supplier_order_line_id uuid REFERENCES public.supplier_order_lines(id) ON DELETE RESTRICT;
ALTER TABLE public.material_purchases
  ADD COLUMN supplier_order_line_id uuid REFERENCES public.supplier_order_lines(id) ON DELETE RESTRICT;

CREATE INDEX supplier_orders_store_status_expected_idx ON public.supplier_orders (store_id, status, expected_date);
CREATE INDEX supplier_orders_supplier_store_idx ON public.supplier_orders (supplier_id, store_id);
CREATE INDEX supplier_order_lines_order_id_idx ON public.supplier_order_lines (supplier_order_id);
CREATE INDEX supplier_order_lines_store_kind_item_idx ON public.supplier_order_lines (store_id, line_type, item_id, variant_id);
CREATE INDEX supplier_order_lines_store_kind_material_idx ON public.supplier_order_lines (store_id, line_type, material_id);
CREATE INDEX supplier_order_lines_material_id_idx ON public.supplier_order_lines (material_id);
CREATE INDEX supplier_order_lines_variant_id_idx ON public.supplier_order_lines (variant_id);
CREATE INDEX purchases_supplier_order_line_id_idx ON public.purchases (supplier_order_line_id) WHERE supplier_order_line_id IS NOT NULL;
CREATE INDEX material_purchases_supplier_order_line_id_idx ON public.material_purchases (supplier_order_line_id) WHERE supplier_order_line_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.supplier_order_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER supplier_orders_set_updated_at
  BEFORE UPDATE ON public.supplier_orders
  FOR EACH ROW EXECUTE FUNCTION public.supplier_order_set_updated_at();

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
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order_id uuid;
  v_order_number text;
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
  IF p_supplier_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = p_supplier_id) THEN
    RAISE EXCEPTION 'Select a valid supplier';
  END IF;
  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lines) = 0 THEN
    RAISE EXCEPTION 'Add at least one supplier-order line';
  END IF;

  v_order_id := gen_random_uuid();
  v_order_number := 'PO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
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
REVOKE ALL ON FUNCTION public.create_supplier_order(uuid, uuid, date, date, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_supplier_order(uuid, uuid, date, date, text, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_supplier_order_status(p_order_id uuid, p_status text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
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
REVOKE ALL ON FUNCTION public.set_supplier_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_supplier_order_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_supplier_order_receipt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order_id uuid;
  v_store_id uuid;
  v_supplier_id uuid;
  v_status text;
  v_line_type text;
  v_item_id uuid;
  v_material_id uuid;
  v_variant_id uuid;
  v_quantity_ordered numeric;
  v_already_received numeric := 0;
BEGIN
  IF NEW.supplier_order_line_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT l.supplier_order_id, l.store_id, o.supplier_id, o.status,
         l.line_type, l.item_id, l.material_id, l.variant_id, l.quantity_ordered
    INTO v_order_id, v_store_id, v_supplier_id, v_status,
         v_line_type, v_item_id, v_material_id, v_variant_id, v_quantity_ordered
  FROM public.supplier_order_lines l
  JOIN public.supplier_orders o ON o.id = l.supplier_order_id
  WHERE l.id = NEW.supplier_order_line_id
  FOR UPDATE OF l, o;

  IF NOT FOUND OR NOT public.user_has_store_access(v_store_id) THEN
    RAISE EXCEPTION 'Supplier-order line not found or access denied';
  END IF;
  IF v_status NOT IN ('ordered', 'partially_received') THEN
    RAISE EXCEPTION 'Only an open, placed supplier order can be matched to a bill';
  END IF;

  IF TG_TABLE_NAME = 'purchases' THEN
    IF v_line_type <> 'finished_item'
       OR NEW.item_id IS DISTINCT FROM v_item_id
       OR NEW.variant_id IS DISTINCT FROM v_variant_id
       OR NEW.store_id IS DISTINCT FROM v_store_id
       OR NEW.supplier_id IS DISTINCT FROM v_supplier_id
       OR NEW.quantity <= 0 THEN
      RAISE EXCEPTION 'This finished-item bill line does not match the supplier order';
    END IF;
    SELECT COALESCE(sum(p.quantity), 0) INTO v_already_received
    FROM public.purchases p
    WHERE p.supplier_order_line_id = NEW.supplier_order_line_id
      AND p.status IS DISTINCT FROM 'cancelled'
      AND p.id IS DISTINCT FROM NEW.id;
  ELSE
    IF v_line_type <> 'material'
       OR NEW.material_id IS DISTINCT FROM v_material_id
       OR NEW.store_id IS DISTINCT FROM v_store_id
       OR NEW.supplier_id IS DISTINCT FROM v_supplier_id
       OR NEW.quantity <= 0 THEN
      RAISE EXCEPTION 'This material bill line does not match the supplier order';
    END IF;
    SELECT COALESCE(sum(mp.quantity), 0) INTO v_already_received
    FROM public.material_purchases mp
    WHERE mp.supplier_order_line_id = NEW.supplier_order_line_id
      AND mp.id IS DISTINCT FROM NEW.id;
  END IF;

  IF v_already_received + NEW.quantity > v_quantity_ordered THEN
    RAISE EXCEPTION 'Bill quantity exceeds the supplier order quantity still outstanding';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_supplier_order_receipt() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_supplier_order_receipt() TO service_role;
CREATE TRIGGER validate_purchase_supplier_order_receipt
  BEFORE INSERT OR UPDATE OF supplier_order_line_id, quantity, item_id, variant_id, supplier_id, store_id
  ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.validate_supplier_order_receipt();
CREATE TRIGGER validate_material_purchase_supplier_order_receipt
  BEFORE INSERT OR UPDATE OF supplier_order_line_id, quantity, material_id, supplier_id, store_id
  ON public.material_purchases FOR EACH ROW EXECUTE FUNCTION public.validate_supplier_order_receipt();

CREATE OR REPLACE FUNCTION public.refresh_supplier_order_receipt_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_line_id uuid;
  v_order_id uuid;
  v_order_status text;
  v_has_lines boolean;
  v_all_received boolean;
  v_any_received boolean;
  v_next_status text;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    v_line_id := OLD.supplier_order_line_id;
    IF v_line_id IS NOT NULL THEN
      SELECT l.supplier_order_id INTO v_order_id FROM public.supplier_order_lines l WHERE l.id = v_line_id;
      IF v_order_id IS NOT NULL THEN
        PERFORM public.refresh_supplier_order_receipt_status_for_order(v_order_id);
      END IF;
    END IF;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    v_line_id := NEW.supplier_order_line_id;
    IF v_line_id IS NOT NULL THEN
      SELECT l.supplier_order_id INTO v_order_id FROM public.supplier_order_lines l WHERE l.id = v_line_id;
      IF v_order_id IS NOT NULL THEN
        PERFORM public.refresh_supplier_order_receipt_status_for_order(v_order_id);
      END IF;
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE ALL ON FUNCTION public.refresh_supplier_order_receipt_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_supplier_order_receipt_status() TO service_role;

CREATE OR REPLACE FUNCTION public.refresh_supplier_order_receipt_status_for_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_has_lines boolean;
  v_all_received boolean;
  v_any_received boolean;
  v_current_status text;
  v_next_status text;
BEGIN
  SELECT so.status INTO v_current_status
  FROM public.supplier_orders so WHERE so.id = p_order_id FOR UPDATE;
  IF NOT FOUND OR v_current_status = 'cancelled' THEN
    RETURN;
  END IF;

  SELECT count(*) > 0,
         COALESCE(bool_and(progress.received_quantity >= progress.quantity_ordered), false),
         COALESCE(bool_or(progress.received_quantity > 0), false)
    INTO v_has_lines, v_all_received, v_any_received
  FROM (
    SELECT l.quantity_ordered,
      COALESCE((SELECT sum(p.quantity) FROM public.purchases p
                WHERE p.supplier_order_line_id = l.id AND p.status IS DISTINCT FROM 'cancelled'), 0)
      + COALESCE((SELECT sum(mp.quantity) FROM public.material_purchases mp
                  WHERE mp.supplier_order_line_id = l.id), 0) AS received_quantity
    FROM public.supplier_order_lines l WHERE l.supplier_order_id = p_order_id
  ) progress;

  IF NOT v_has_lines OR v_current_status = 'draft' THEN
    RETURN;
  ELSIF v_all_received THEN
    v_next_status := 'received';
  ELSIF v_any_received THEN
    v_next_status := 'partially_received';
  ELSE
    v_next_status := 'ordered';
  END IF;
  UPDATE public.supplier_orders SET status = v_next_status WHERE id = p_order_id;
END;
$$;
REVOKE ALL ON FUNCTION public.refresh_supplier_order_receipt_status_for_order(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_supplier_order_receipt_status_for_order(uuid) TO service_role;

CREATE TRIGGER refresh_purchase_supplier_order_status
  AFTER INSERT OR UPDATE OF supplier_order_line_id, quantity, status OR DELETE
  ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.refresh_supplier_order_receipt_status();
CREATE TRIGGER refresh_material_purchase_supplier_order_status
  AFTER INSERT OR UPDATE OF supplier_order_line_id, quantity OR DELETE
  ON public.material_purchases FOR EACH ROW EXECUTE FUNCTION public.refresh_supplier_order_receipt_status();