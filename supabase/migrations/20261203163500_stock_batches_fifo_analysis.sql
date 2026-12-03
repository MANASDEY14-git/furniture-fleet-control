-- Migration: Stock Batch / Lot Tracking with FIFO Consumption & Batch Analysis
-- Solves pooled-stock date overwriting by tracking every stock inflow as an independent batch.

-- ============================================================================
-- 1. TABLES: stock_batches & stock_batch_allocations
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.stock_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.item_variants(id) ON DELETE CASCADE,
  batch_number text NOT NULL,
  source_type text NOT NULL CHECK (
    source_type IN ('purchase', 'production', 'opening_balance', 'adjustment', 'transfer_in', 'backfill')
  ),
  source_id uuid,
  received_date date NOT NULL DEFAULT CURRENT_DATE,
  initial_quantity numeric NOT NULL CHECK (initial_quantity >= 0),
  quantity_remaining numeric NOT NULL CHECK (quantity_remaining >= 0),
  unit_cost numeric NOT NULL DEFAULT 0,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_batches_item_fifo
  ON public.stock_batches (item_id, variant_id, store_id, received_date ASC, created_at ASC)
  WHERE is_active = true AND quantity_remaining > 0;

CREATE INDEX IF NOT EXISTS idx_stock_batches_source
  ON public.stock_batches (source_type, source_id);

CREATE TABLE IF NOT EXISTS public.stock_batch_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.stock_batches(id) ON DELETE CASCADE,
  reference_type text NOT NULL CHECK (
    reference_type IN ('sale', 'adjustment', 'transfer_out', 'purchase_reversal')
  ),
  reference_id uuid NOT NULL,
  quantity numeric NOT NULL CHECK (quantity > 0),
  unit_cost numeric NOT NULL DEFAULT 0,
  allocated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_batch_allocations_ref
  ON public.stock_batch_allocations (reference_type, reference_id);

CREATE INDEX IF NOT EXISTS idx_stock_batch_allocations_batch
  ON public.stock_batch_allocations (batch_id);

-- RLS Policies
ALTER TABLE public.stock_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_batch_allocations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view stock batches for accessible stores" ON public.stock_batches;
CREATE POLICY "Users can view stock batches for accessible stores"
  ON public.stock_batches
  FOR SELECT
  USING (public.user_has_store_access(store_id));

DROP POLICY IF EXISTS "Users can manage stock batches for accessible stores" ON public.stock_batches;
CREATE POLICY "Users can manage stock batches for accessible stores"
  ON public.stock_batches
  FOR ALL
  USING (public.user_has_store_access(store_id))
  WITH CHECK (public.user_has_store_access(store_id));

DROP POLICY IF EXISTS "Users can view stock batch allocations for accessible stores" ON public.stock_batch_allocations;
CREATE POLICY "Users can view stock batch allocations for accessible stores"
  ON public.stock_batch_allocations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.stock_batches sb
      WHERE sb.id = stock_batch_allocations.batch_id
        AND public.user_has_store_access(sb.store_id)
    )
  );

-- ============================================================================
-- 2. HELPER FUNCTIONS: Batch Number, FIFO Consume, Allocation Restore
-- ============================================================================

CREATE OR REPLACE FUNCTION public.generate_batch_number(p_received_date date DEFAULT CURRENT_DATE)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN 'B-' || to_char(COALESCE(p_received_date, CURRENT_DATE), 'YYYYMMDD') || '-' || upper(substring(gen_random_uuid()::text, 1, 6));
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_stock_fifo(
  p_store_id uuid,
  p_item_id uuid,
  p_variant_id uuid,
  p_qty numeric,
  p_ref_type text,
  p_ref_id uuid
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining numeric := COALESCE(p_qty, 0);
  v_batch RECORD;
  v_take numeric;
BEGIN
  IF v_remaining <= 0 OR p_item_id IS NULL THEN
    RETURN 0;
  END IF;

  FOR v_batch IN
    SELECT id, quantity_remaining, unit_cost
    FROM public.stock_batches
    WHERE item_id = p_item_id
      AND (p_store_id IS NULL OR store_id = p_store_id)
      AND (
        (p_variant_id IS NULL AND variant_id IS NULL)
        OR variant_id = p_variant_id
      )
      AND is_active = true
      AND quantity_remaining > 0
    ORDER BY received_date ASC, created_at ASC, id ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining <= 0;

    v_take := LEAST(v_batch.quantity_remaining, v_remaining);

    UPDATE public.stock_batches
    SET quantity_remaining = quantity_remaining - v_take,
        updated_at = now()
    WHERE id = v_batch.id;

    INSERT INTO public.stock_batch_allocations (
      batch_id, reference_type, reference_id, quantity, unit_cost
    ) VALUES (
      v_batch.id, p_ref_type, p_ref_id, v_take, v_batch.unit_cost
    );

    v_remaining := v_remaining - v_take;
  END LOOP;

  RETURN COALESCE(p_qty, 0) - v_remaining;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_stock_from_allocations(
  p_ref_type text,
  p_ref_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_alloc RECORD;
BEGIN
  FOR v_alloc IN
    SELECT id, batch_id, quantity
    FROM public.stock_batch_allocations
    WHERE reference_type = p_ref_type
      AND reference_id = p_ref_id
    ORDER BY allocated_at DESC, id DESC
  LOOP
    UPDATE public.stock_batches
    SET quantity_remaining = LEAST(initial_quantity, quantity_remaining + v_alloc.quantity),
        is_active = true,
        updated_at = now()
    WHERE id = v_alloc.batch_id;

    DELETE FROM public.stock_batch_allocations WHERE id = v_alloc.id;
  END LOOP;
END;
$$;

-- ============================================================================
-- 3. BACKFILL EXISTING STOCK INTO INITIAL BATCHES
-- ============================================================================

-- Backfill items with variants
INSERT INTO public.stock_batches (
  store_id, item_id, variant_id, batch_number, source_type, source_id,
  received_date, initial_quantity, quantity_remaining, unit_cost, notes
)
SELECT
  i.store_id,
  i.id,
  iv.id,
  public.generate_batch_number(COALESCE(i.stock_receive_date, i.created_at::date, CURRENT_DATE)),
  'backfill',
  iv.id,
  COALESCE(i.stock_receive_date, i.created_at::date, CURRENT_DATE),
  GREATEST(0, COALESCE(iv.quantity_available, 0)),
  GREATEST(0, COALESCE(iv.quantity_available, 0)),
  COALESCE(iv.cost_price, i.cost_price, 0),
  'Initial batch backfilled from existing variant stock'
FROM public.item_variants iv
JOIN public.items i ON i.id = iv.parent_item_id
WHERE COALESCE(iv.is_discontinued, false) = false
  AND COALESCE(iv.quantity_available, 0) > 0
  AND NOT EXISTS (
    SELECT 1 FROM public.stock_batches sb
    WHERE sb.item_id = i.id AND sb.variant_id = iv.id
  );

-- Backfill items without active variants
INSERT INTO public.stock_batches (
  store_id, item_id, variant_id, batch_number, source_type, source_id,
  received_date, initial_quantity, quantity_remaining, unit_cost, notes
)
SELECT
  i.store_id,
  i.id,
  NULL,
  public.generate_batch_number(COALESCE(i.stock_receive_date, i.created_at::date, CURRENT_DATE)),
  'backfill',
  i.id,
  COALESCE(i.stock_receive_date, i.created_at::date, CURRENT_DATE),
  GREATEST(0, COALESCE(i.quantity_available, 0)),
  GREATEST(0, COALESCE(i.quantity_available, 0)),
  COALESCE(i.cost_price, 0),
  'Initial batch backfilled from existing item stock'
FROM public.items i
WHERE COALESCE(i.is_discontinued, false) = false
  AND COALESCE(i.quantity_available, 0) > 0
  AND NOT EXISTS (
    SELECT 1 FROM public.item_variants iv
    WHERE iv.parent_item_id = i.id AND COALESCE(iv.is_discontinued, false) = false
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.stock_batches sb
    WHERE sb.item_id = i.id AND sb.variant_id IS NULL
  );

-- ============================================================================
-- 4. TRIGGERS: Purchases, Sales Order Items, Stock Adjustments, New Items
-- ============================================================================

-- 4a. Update update_item_stock_on_purchase to create a stock_batch
CREATE OR REPLACE FUNCTION public.update_item_stock_on_purchase()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unit_cost numeric;
BEGIN
  v_unit_cost := CASE WHEN COALESCE(NEW.quantity, 0) > 0 THEN COALESCE(NEW.total_cost, 0) / NEW.quantity ELSE 0 END;

  IF NEW.variant_id IS NOT NULL THEN
    UPDATE public.item_variants
    SET
      quantity_available = quantity_available + NEW.quantity,
      cost_price = CASE 
        WHEN quantity_available + NEW.quantity > 0 THEN
          ((quantity_available * cost_price) + NEW.total_cost) / (quantity_available + NEW.quantity)
        ELSE v_unit_cost
      END,
      updated_at = now()
    WHERE id = NEW.variant_id;

    UPDATE public.items
    SET 
      cost_price = CASE 
        WHEN quantity_available > 0 THEN
          ((quantity_available * cost_price) + NEW.total_cost) / (quantity_available + NEW.quantity)
        ELSE v_unit_cost
      END,
      last_restocked_date = NEW.date,
      updated_at = now()
    WHERE id = NEW.item_id;
  ELSE
    UPDATE public.items
    SET 
      quantity_available = quantity_available + NEW.quantity,
      cost_price = CASE 
        WHEN quantity_available + NEW.quantity > 0 THEN
          ((quantity_available * cost_price) + NEW.total_cost) / (quantity_available + NEW.quantity)
        ELSE v_unit_cost
      END,
      last_restocked_date = NEW.date,
      updated_at = now()
    WHERE id = NEW.item_id;
  END IF;

  -- Create a dedicated batch for this purchase
  IF COALESCE(NEW.quantity, 0) > 0 AND NEW.item_id IS NOT NULL THEN
    INSERT INTO public.stock_batches (
      store_id, item_id, variant_id, batch_number, source_type, source_id,
      received_date, initial_quantity, quantity_remaining, unit_cost, notes
    ) VALUES (
      NEW.store_id,
      NEW.item_id,
      NEW.variant_id,
      public.generate_batch_number(NEW.date),
      'purchase',
      NEW.id,
      COALESCE(NEW.date, CURRENT_DATE),
      NEW.quantity,
      NEW.quantity,
      v_unit_cost,
      'Purchase' || COALESCE(' #' || NEW.invoice_number, '')
    );
  END IF;

  RETURN NEW;
END;
$$;

-- 4b. Handle purchase cancellation (deactivate/zero out its batch) & deletion
CREATE OR REPLACE FUNCTION public.handle_purchase_batch_reversal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.stock_batches
    SET quantity_remaining = 0,
        is_active = false,
        updated_at = now()
    WHERE source_type = 'purchase' AND source_id = OLD.id;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'cancelled' THEN
    UPDATE public.stock_batches
    SET quantity_remaining = 0,
        is_active = false,
        notes = COALESCE(notes || ' | ', '') || 'Cancelled',
        updated_at = now()
    WHERE source_type = 'purchase' AND source_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_purchase_batch_reversal ON public.purchases;
CREATE TRIGGER trg_purchase_batch_reversal
  AFTER UPDATE OF status OR DELETE ON public.purchases
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_purchase_batch_reversal();

-- 4c. Sales order items FIFO consumption / restoration trigger
CREATE OR REPLACE FUNCTION public.handle_sales_order_item_batch_fifo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_store_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF COALESCE(OLD.stock_deducted, false) = true THEN
      PERFORM public.restore_stock_from_allocations('sale', OLD.id);
    END IF;
    RETURN OLD;
  END IF;

  SELECT store_id INTO v_store_id
  FROM public.sales_orders
  WHERE id = NEW.order_id;

  IF TG_OP = 'INSERT' THEN
    IF COALESCE(NEW.stock_deducted, false) = true AND COALESCE(NEW.is_removed, false) = false THEN
      PERFORM public.consume_stock_fifo(v_store_id, NEW.item_id, NEW.variant_id, NEW.quantity, 'sale', NEW.id);
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF COALESCE(OLD.stock_deducted, false) = false AND COALESCE(NEW.stock_deducted, false) = true AND COALESCE(NEW.is_removed, false) = false THEN
      PERFORM public.consume_stock_fifo(v_store_id, NEW.item_id, NEW.variant_id, NEW.quantity, 'sale', NEW.id);
    ELSIF COALESCE(OLD.stock_deducted, false) = true AND COALESCE(NEW.stock_deducted, false) = false THEN
      PERFORM public.restore_stock_from_allocations('sale', NEW.id);
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sales_order_item_batch_fifo ON public.sales_order_items;
CREATE TRIGGER trg_sales_order_item_batch_fifo
  AFTER INSERT OR UPDATE OF stock_deducted OR DELETE ON public.sales_order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_sales_order_item_batch_fifo();

-- 4d. Update apply_stock_adjustment to create/consume batches
CREATE OR REPLACE FUNCTION public.apply_stock_adjustment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_unit_cost numeric := 0;
BEGIN
  IF NEW.variant_id IS NOT NULL THEN
    UPDATE public.item_variants
    SET quantity_available = quantity_available + NEW.quantity_change,
        updated_at = NOW()
    WHERE id = NEW.variant_id
    RETURNING COALESCE(cost_price, 0) INTO v_unit_cost;
  ELSIF NEW.item_id IS NOT NULL THEN
    UPDATE public.items
    SET quantity_available = quantity_available + NEW.quantity_change,
        updated_at = NOW()
    WHERE id = NEW.item_id
    RETURNING COALESCE(cost_price, 0) INTO v_unit_cost;
  END IF;

  IF NEW.item_id IS NOT NULL THEN
    IF NEW.quantity_change > 0 THEN
      INSERT INTO public.stock_batches (
        store_id, item_id, variant_id, batch_number, source_type, source_id,
        received_date, initial_quantity, quantity_remaining, unit_cost, notes
      ) VALUES (
        NEW.store_id,
        NEW.item_id,
        NEW.variant_id,
        public.generate_batch_number(CURRENT_DATE),
        'adjustment',
        NEW.id,
        CURRENT_DATE,
        NEW.quantity_change,
        NEW.quantity_change,
        COALESCE(v_unit_cost, 0),
        COALESCE(NEW.reason, 'Stock adjustment (' || NEW.adjustment_type || ')')
      );
    ELSIF NEW.quantity_change < 0 THEN
      PERFORM public.consume_stock_fifo(
        NEW.store_id,
        NEW.item_id,
        NEW.variant_id,
        ABS(NEW.quantity_change),
        'adjustment',
        NEW.id
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 4e. Create initial batch when a new item is inserted directly with stock > 0
CREATE OR REPLACE FUNCTION public.create_initial_batch_for_new_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(NEW.quantity_available, 0) > 0 THEN
    INSERT INTO public.stock_batches (
      store_id, item_id, variant_id, batch_number, source_type, source_id,
      received_date, initial_quantity, quantity_remaining, unit_cost, notes
    ) VALUES (
      NEW.store_id,
      NEW.id,
      NULL,
      public.generate_batch_number(COALESCE(NEW.stock_receive_date, CURRENT_DATE)),
      'opening_balance',
      NEW.id,
      COALESCE(NEW.stock_receive_date, CURRENT_DATE),
      NEW.quantity_available,
      NEW.quantity_available,
      COALESCE(NEW.cost_price, 0),
      'Initial item stock'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_create_initial_batch_for_new_item ON public.items;
CREATE TRIGGER trg_create_initial_batch_for_new_item
  AFTER INSERT ON public.items
  FOR EACH ROW
  EXECUTE FUNCTION public.create_initial_batch_for_new_item();

-- ============================================================================
-- 5. RPC: get_batch_analysis
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_batch_analysis(
  p_store_id uuid DEFAULT NULL,
  p_item_id uuid DEFAULT NULL,
  p_include_depleted boolean DEFAULT false
)
RETURNS TABLE (
  batch_id uuid,
  batch_number text,
  store_id uuid,
  store_name text,
  item_id uuid,
  item_name text,
  variant_id uuid,
  variant_name text,
  category_name text,
  source_type text,
  received_date date,
  age_days integer,
  age_bucket text,
  initial_quantity numeric,
  quantity_remaining numeric,
  quantity_sold numeric,
  unit_cost numeric,
  selling_price numeric,
  remaining_cost_value numeric,
  remaining_selling_value numeric,
  notes text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sb.id AS batch_id,
    sb.batch_number,
    sb.store_id,
    st.name AS store_name,
    sb.item_id,
    i.name AS item_name,
    sb.variant_id,
    iv.variant_name,
    c.name AS category_name,
    sb.source_type,
    sb.received_date,
    (CURRENT_DATE - sb.received_date)::integer AS age_days,
    CASE
      WHEN (CURRENT_DATE - sb.received_date) <= 180 THEN 'Healthy'
      WHEN (CURRENT_DATE - sb.received_date) <= 270 THEN 'Watch'
      WHEN (CURRENT_DATE - sb.received_date) <= 365 THEN 'Slow Moving'
      WHEN (CURRENT_DATE - sb.received_date) <= 540 THEN 'Dead Stock'
      ELSE 'Critical'
    END AS age_bucket,
    sb.initial_quantity,
    sb.quantity_remaining,
    GREATEST(0, sb.initial_quantity - sb.quantity_remaining) AS quantity_sold,
    sb.unit_cost,
    COALESCE(iv.selling_price, i.selling_price, 0)::numeric AS selling_price,
    (sb.quantity_remaining * sb.unit_cost)::numeric AS remaining_cost_value,
    (sb.quantity_remaining * COALESCE(iv.selling_price, i.selling_price, 0))::numeric AS remaining_selling_value,
    sb.notes
  FROM public.stock_batches sb
  JOIN public.items i ON i.id = sb.item_id
  LEFT JOIN public.item_variants iv ON iv.id = sb.variant_id
  LEFT JOIN public.stores st ON st.id = sb.store_id
  LEFT JOIN public.categories c ON c.id = i.category_id
  WHERE sb.is_active = true
    AND COALESCE(i.is_discontinued, false) = false
    AND public.user_has_store_access(sb.store_id)
    AND (p_store_id IS NULL OR sb.store_id = p_store_id)
    AND (p_item_id IS NULL OR sb.item_id = p_item_id)
    AND (p_include_depleted = true OR sb.quantity_remaining > 0)
  ORDER BY sb.received_date ASC, sb.created_at ASC;
END;
$$;

-- ============================================================================
-- 6. UPDATE get_inventory_intelligence TO USE OLDEST ACTIVE BATCH DATE
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_inventory_intelligence(
  p_store_id uuid DEFAULT NULL,
  p_start_date date DEFAULT NULL,
  p_end_date date DEFAULT NULL,
  p_category_id uuid DEFAULT NULL,
  p_supplier_id uuid DEFAULT NULL,
  p_brand text DEFAULT NULL,
  p_warehouse text DEFAULT NULL,
  p_age_min_days integer DEFAULT NULL,
  p_age_max_days integer DEFAULT NULL,
  p_price_min numeric DEFAULT NULL,
  p_price_max numeric DEFAULT NULL
)
RETURNS TABLE (
  item_id uuid,
  item_name text,
  category_id uuid,
  category_name text,
  supplier_id uuid,
  supplier_name text,
  store_id uuid,
  store_name text,
  brand text,
  warehouse text,
  image_url text,
  stock_receive_date date,
  quantity_available numeric,
  cost_price numeric,
  selling_price numeric,
  inventory_value numeric,
  inventory_cost numeric,
  units_sold_period numeric,
  revenue_period numeric,
  gross_profit_period numeric,
  last_sold_date date,
  days_since_last_sale integer,
  stock_age_days integer,
  stock_age_bucket text,
  monthly_velocity numeric,
  days_to_sell numeric,
  reorder_status text,
  hero_score numeric,
  cash_locked numeric,
  recommended_action text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_period_days integer;
BEGIN
  IF p_start_date IS NULL OR p_end_date IS NULL THEN
    SELECT start_date, end_date
    INTO p_start_date, p_end_date
    FROM public.financial_years
    WHERE is_active = true AND is_closed = false
    LIMIT 1;
  END IF;

  v_period_days := GREATEST(1, (p_end_date - p_start_date));

  RETURN QUERY
  WITH sales_agg AS (
    SELECT
      soi.item_id,
      COALESCE(SUM(soi.quantity), 0)::numeric AS units_sold,
      COALESCE(SUM(soi.total_price), 0)::numeric AS revenue,
      MAX(so.date) AS last_sold
    FROM public.sales_order_items soi
    JOIN public.sales_orders so ON so.id = soi.order_id
    WHERE so.date BETWEEN p_start_date AND p_end_date
      AND COALESCE(so.status, '') <> 'cancelled'
      AND COALESCE(so.delivery_status, '') <> 'Cancelled'
      AND COALESCE(soi.is_removed, false) = false
    GROUP BY soi.item_id
  ),
  last_sale_ever AS (
    SELECT soi.item_id, MAX(so.date) AS last_ever
    FROM public.sales_order_items soi
    JOIN public.sales_orders so ON so.id = soi.order_id
    WHERE COALESCE(so.status, '') <> 'cancelled'
      AND COALESCE(soi.is_removed, false) = false
    GROUP BY soi.item_id
  ),
  oldest_active_batch AS (
    SELECT
      sb.item_id,
      MIN(sb.received_date) AS oldest_received_date
    FROM public.stock_batches sb
    WHERE sb.is_active = true
      AND sb.quantity_remaining > 0
    GROUP BY sb.item_id
  ),
  base AS (
    SELECT
      i.id AS item_id,
      i.name AS item_name,
      i.category_id,
      c.name AS category_name,
      i.supplier_id,
      s.name AS supplier_name,
      i.store_id,
      st.name AS store_name,
      i.brand,
      i.warehouse,
      i.image_url,
      COALESCE(oab.oldest_received_date, i.stock_receive_date) AS stock_receive_date,
      COALESCE(i.quantity_available, 0)::numeric AS qty,
      COALESCE(i.cost_price, 0)::numeric AS cp,
      COALESCE(i.selling_price, 0)::numeric AS sp,
      COALESCE(sa.units_sold, 0)::numeric AS units_sold_period,
      COALESCE(sa.revenue, 0)::numeric AS revenue_period,
      COALESCE(lse.last_ever, sa.last_sold) AS last_sold_date,
      CASE WHEN COALESCE(oab.oldest_received_date, i.stock_receive_date) IS NOT NULL
        THEN (CURRENT_DATE - COALESCE(oab.oldest_received_date, i.stock_receive_date))::integer
        ELSE NULL END AS stock_age_days
    FROM public.items i
    LEFT JOIN public.categories c ON c.id = i.category_id
    LEFT JOIN public.suppliers s ON s.id = i.supplier_id
    LEFT JOIN public.stores st ON st.id = i.store_id
    LEFT JOIN sales_agg sa ON sa.item_id = i.id
    LEFT JOIN last_sale_ever lse ON lse.item_id = i.id
    LEFT JOIN oldest_active_batch oab ON oab.item_id = i.id
    WHERE (p_store_id IS NULL OR i.store_id = p_store_id)
      AND (p_category_id IS NULL OR i.category_id = p_category_id)
      AND (p_supplier_id IS NULL OR i.supplier_id = p_supplier_id)
      AND (p_brand IS NULL OR i.brand = p_brand)
      AND (p_warehouse IS NULL OR i.warehouse = p_warehouse)
      AND (p_price_min IS NULL OR COALESCE(i.cost_price, 0) >= p_price_min)
      AND (p_price_max IS NULL OR COALESCE(i.cost_price, 0) <= p_price_max)
      AND public.user_has_store_access(i.store_id)
      AND COALESCE(i.is_discontinued, false) = false
  ),
  scored AS (
    SELECT
      b.*,
      (b.qty * b.cp) AS inv_cost,
      (b.qty * b.sp) AS inv_value,
      (b.revenue_period - (b.units_sold_period * b.cp)) AS gross_profit,
      CASE WHEN b.last_sold_date IS NOT NULL
        THEN (CURRENT_DATE - b.last_sold_date)::integer
        ELSE NULL END AS days_since_last_sale,
      CASE
        WHEN b.stock_age_days IS NULL THEN 'Unknown'
        WHEN b.stock_age_days <= 180 THEN 'Healthy'
        WHEN b.stock_age_days <= 270 THEN 'Watch'
        WHEN b.stock_age_days <= 365 THEN 'Slow Moving'
        WHEN b.stock_age_days <= 540 THEN 'Dead Stock'
        ELSE 'Critical'
      END AS stock_age_bucket,
      ROUND((b.units_sold_period / GREATEST(1.0, v_period_days / 30.0))::numeric, 2) AS monthly_velocity,
      CASE
        WHEN b.units_sold_period > 0 AND v_period_days > 0
          THEN ROUND((b.qty / (b.units_sold_period / v_period_days))::numeric, 1)
        ELSE NULL
      END AS days_to_sell,
      CASE
        WHEN b.qty <= 0 THEN 'Reorder Soon'
        WHEN b.units_sold_period = 0 AND COALESCE(b.stock_age_days, 0) > 180 THEN 'Stale'
        WHEN b.units_sold_period > 0 AND (b.qty / (b.units_sold_period / GREATEST(1.0, v_period_days))) < 30 THEN 'Reorder Soon'
        WHEN b.units_sold_period > 0 AND (b.qty / (b.units_sold_period / GREATEST(1.0, v_period_days))) > 180 THEN 'Overstocked'
        ELSE 'Healthy'
      END AS reorder_status,
      LEAST(100, ROUND((
        (LEAST(1, b.revenue_period / 100000.0) * 50) +
        (LEAST(1, b.units_sold_period / 20.0) * 30) +
        (CASE WHEN b.qty > 0 THEN 20 ELSE 0 END)
      )::numeric, 1)) AS hero_score,
      CASE
        WHEN COALESCE(b.stock_age_days, 0) > 180 THEN (b.qty * b.cp)
        ELSE 0
      END AS cash_locked
    FROM base b
    WHERE (p_age_min_days IS NULL OR COALESCE(b.stock_age_days, 0) >= p_age_min_days)
      AND (p_age_max_days IS NULL OR COALESCE(b.stock_age_days, 0) <= p_age_max_days)
  )
  SELECT
    sc.item_id,
    sc.item_name,
    sc.category_id,
    sc.category_name,
    sc.supplier_id,
    sc.supplier_name,
    sc.store_id,
    sc.store_name,
    sc.brand,
    sc.warehouse,
    sc.image_url,
    sc.stock_receive_date,
    sc.qty AS quantity_available,
    sc.cp AS cost_price,
    sc.sp AS selling_price,
    sc.inv_value AS inventory_value,
    sc.inv_cost AS inventory_cost,
    sc.units_sold_period,
    sc.revenue_period,
    sc.gross_profit AS gross_profit_period,
    sc.last_sold_date,
    sc.days_since_last_sale,
    sc.stock_age_days,
    sc.stock_age_bucket,
    sc.monthly_velocity,
    sc.days_to_sell,
    sc.reorder_status,
    sc.hero_score,
    sc.cash_locked,
    CASE
      WHEN sc.stock_age_days > 365 AND sc.qty > 0 THEN 'Clearance Sale'
      WHEN sc.stock_age_days > 270 AND sc.qty > 0 THEN 'Discount'
      WHEN sc.stock_age_days > 180 AND sc.qty > 0 THEN 'Bundle Product'
      WHEN sc.hero_score >= 70 THEN 'Increase Marketing'
      ELSE 'Keep Normal'
    END AS recommended_action
  FROM scored sc
  ORDER BY sc.inventory_value DESC;
END;
$$;

NOTIFY pgrst, 'reload schema';
