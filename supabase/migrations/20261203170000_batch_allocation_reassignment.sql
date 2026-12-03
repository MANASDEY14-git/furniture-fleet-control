-- Migration: Batch Allocation Inspection & Reassignment
-- Allows users to view which batch was deducted for a sale and reassign it to another batch
-- without modifying the Sales Order form.

CREATE OR REPLACE FUNCTION public.get_item_sale_batch_allocations(
  p_item_id uuid,
  p_store_id uuid DEFAULT NULL
)
RETURNS TABLE (
  allocation_id uuid,
  batch_id uuid,
  batch_number text,
  batch_received_date date,
  variant_id uuid,
  variant_name text,
  sales_order_item_id uuid,
  order_id uuid,
  order_number text,
  order_date date,
  customer_name text,
  allocated_quantity numeric,
  unit_cost numeric,
  allocated_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sba.id AS allocation_id,
    sb.id AS batch_id,
    sb.batch_number,
    sb.received_date AS batch_received_date,
    sb.variant_id,
    iv.variant_name,
    soi.id AS sales_order_item_id,
    so.id AS order_id,
    so.order_number,
    so.date AS order_date,
    c.name AS customer_name,
    sba.quantity AS allocated_quantity,
    sba.unit_cost,
    sba.allocated_at
  FROM public.stock_batch_allocations sba
  JOIN public.stock_batches sb ON sb.id = sba.batch_id
  JOIN public.sales_order_items soi ON soi.id = sba.reference_id
  JOIN public.sales_orders so ON so.id = soi.order_id
  LEFT JOIN public.customers c ON c.id = so.customer_id
  LEFT JOIN public.item_variants iv ON iv.id = sb.variant_id
  WHERE sba.reference_type = 'sale'
    AND sb.item_id = p_item_id
    AND (p_store_id IS NULL OR sb.store_id = p_store_id)
    AND public.user_has_store_access(sb.store_id)
    AND COALESCE(soi.is_removed, false) = false
    AND COALESCE(so.status, '') <> 'cancelled'
  ORDER BY so.date DESC, sba.allocated_at DESC
  LIMIT 50;
END;
$$;

CREATE OR REPLACE FUNCTION public.reassign_sale_batch_allocation(
  p_allocation_id uuid,
  p_target_batch_id uuid,
  p_quantity numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_alloc RECORD;
  v_old_batch RECORD;
  v_target_batch RECORD;
  v_move_qty numeric;
BEGIN
  SELECT * INTO v_alloc
  FROM public.stock_batch_allocations
  WHERE id = p_allocation_id
    AND reference_type = 'sale'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale batch allocation not found';
  END IF;

  IF v_alloc.batch_id = p_target_batch_id THEN
    RAISE EXCEPTION 'Target batch is already assigned to this allocation';
  END IF;

  SELECT * INTO v_old_batch
  FROM public.stock_batches
  WHERE id = v_alloc.batch_id
  FOR UPDATE;

  SELECT * INTO v_target_batch
  FROM public.stock_batches
  WHERE id = p_target_batch_id
    AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target batch not found or inactive';
  END IF;

  IF NOT public.user_has_store_access(v_old_batch.store_id)
     OR NOT public.user_has_store_access(v_target_batch.store_id) THEN
    RAISE EXCEPTION 'Access denied for store';
  END IF;

  IF v_old_batch.item_id <> v_target_batch.item_id
     OR v_old_batch.variant_id IS DISTINCT FROM v_target_batch.variant_id
     OR v_old_batch.store_id <> v_target_batch.store_id THEN
    RAISE EXCEPTION 'Target batch must belong to the same store, item, and variant';
  END IF;

  v_move_qty := COALESCE(p_quantity, v_alloc.quantity);
  IF v_move_qty <= 0 OR v_move_qty > v_alloc.quantity THEN
    RAISE EXCEPTION 'Invalid quantity to reassign';
  END IF;

  IF v_target_batch.quantity_remaining < v_move_qty THEN
    RAISE EXCEPTION 'Target batch only has % units remaining', v_target_batch.quantity_remaining;
  END IF;

  -- 1. Restore quantity back to the old batch
  UPDATE public.stock_batches
  SET quantity_remaining = LEAST(initial_quantity, quantity_remaining + v_move_qty),
      updated_at = now()
  WHERE id = v_old_batch.id;

  -- 2. Deduct quantity from the target batch
  UPDATE public.stock_batches
  SET quantity_remaining = quantity_remaining - v_move_qty,
      updated_at = now()
  WHERE id = v_target_batch.id;

  -- 3. Update or split the allocation record
  IF v_move_qty = v_alloc.quantity THEN
    UPDATE public.stock_batch_allocations
    SET batch_id = v_target_batch.id,
        unit_cost = v_target_batch.unit_cost,
        allocated_at = now()
    WHERE id = v_alloc.id;
  ELSE
    UPDATE public.stock_batch_allocations
    SET quantity = quantity - v_move_qty
    WHERE id = v_alloc.id;

    INSERT INTO public.stock_batch_allocations (
      batch_id, reference_type, reference_id, quantity, unit_cost
    ) VALUES (
      v_target_batch.id, v_alloc.reference_type, v_alloc.reference_id, v_move_qty, v_target_batch.unit_cost
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'moved_quantity', v_move_qty,
    'from_batch_id', v_old_batch.id,
    'to_batch_id', v_target_batch.id
  );
END;
$$;

NOTIFY pgrst, 'reload schema';
