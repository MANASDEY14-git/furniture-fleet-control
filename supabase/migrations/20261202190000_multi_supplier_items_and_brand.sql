-- Multi-supplier support for items: junction table, RLS, backfill, purchase sync trigger, and search_items_enhanced update

-- 1. Create public.item_suppliers junction table
CREATE TABLE IF NOT EXISTS public.item_suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  last_cost_price numeric,
  is_preferred boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (item_id, supplier_id)
);

CREATE INDEX IF NOT EXISTS idx_item_suppliers_item_id ON public.item_suppliers(item_id);
CREATE INDEX IF NOT EXISTS idx_item_suppliers_supplier_id ON public.item_suppliers(supplier_id);
CREATE INDEX IF NOT EXISTS idx_item_suppliers_store_id ON public.item_suppliers(store_id);

DROP TRIGGER IF EXISTS update_item_suppliers_updated_at ON public.item_suppliers;
CREATE TRIGGER update_item_suppliers_updated_at
  BEFORE UPDATE ON public.item_suppliers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Enable RLS with store-scoped policies
ALTER TABLE public.item_suppliers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Store users can view item_suppliers" ON public.item_suppliers;
CREATE POLICY "Store users can view item_suppliers"
  ON public.item_suppliers
  FOR SELECT
  TO authenticated
  USING (public.user_has_store_access(store_id));

DROP POLICY IF EXISTS "Store users can insert item_suppliers" ON public.item_suppliers;
CREATE POLICY "Store users can insert item_suppliers"
  ON public.item_suppliers
  FOR INSERT
  TO authenticated
  WITH CHECK (public.user_has_store_access(store_id));

DROP POLICY IF EXISTS "Store users can update item_suppliers" ON public.item_suppliers;
CREATE POLICY "Store users can update item_suppliers"
  ON public.item_suppliers
  FOR UPDATE
  TO authenticated
  USING (public.user_has_store_access(store_id))
  WITH CHECK (public.user_has_store_access(store_id));

DROP POLICY IF EXISTS "Store users can delete item_suppliers" ON public.item_suppliers;
CREATE POLICY "Store users can delete item_suppliers"
  ON public.item_suppliers
  FOR DELETE
  TO authenticated
  USING (public.user_has_store_access(store_id));

-- 3. Backfill from existing items where supplier_id IS NOT NULL
INSERT INTO public.item_suppliers (item_id, supplier_id, store_id, last_cost_price, is_preferred)
SELECT
  i.id,
  i.supplier_id,
  i.store_id,
  i.cost_price,
  true
FROM public.items i
WHERE i.supplier_id IS NOT NULL
  AND i.store_id IS NOT NULL
ON CONFLICT (item_id, supplier_id) DO NOTHING;

-- 4. Trigger on public.purchases to upsert item_suppliers on INSERT or UPDATE
CREATE OR REPLACE FUNCTION public.sync_item_supplier_on_purchase()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_unit_cost numeric;
BEGIN
  IF NEW.item_id IS NOT NULL AND NEW.supplier_id IS NOT NULL AND NEW.store_id IS NOT NULL THEN
    v_unit_cost := ROUND(NEW.total_cost / NULLIF(NEW.quantity, 0), 2);

    INSERT INTO public.item_suppliers (item_id, supplier_id, store_id, last_cost_price)
    VALUES (NEW.item_id, NEW.supplier_id, NEW.store_id, v_unit_cost)
    ON CONFLICT (item_id, supplier_id) DO UPDATE
    SET
      last_cost_price = COALESCE(EXCLUDED.last_cost_price, public.item_suppliers.last_cost_price),
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_item_supplier_on_purchase ON public.purchases;
CREATE TRIGGER trg_sync_item_supplier_on_purchase
  AFTER INSERT OR UPDATE ON public.purchases
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_item_supplier_on_purchase();

-- 5. Update search_items_enhanced to match either items.supplier_id OR item_suppliers.supplier_id and return brand
DROP FUNCTION IF EXISTS public.search_items_enhanced(text, uuid, uuid, uuid, boolean, integer, integer);

CREATE OR REPLACE FUNCTION public.search_items_enhanced(
  search_term text DEFAULT NULL,
  store_id_filter uuid DEFAULT NULL,
  category_id_filter uuid DEFAULT NULL,
  supplier_id_filter uuid DEFAULT NULL,
  show_low_stock_only boolean DEFAULT false,
  page_size integer DEFAULT 50,
  page_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  name text,
  quantity_available integer,
  cost_price numeric,
  selling_price numeric,
  store_id uuid,
  category_id uuid,
  supplier_id uuid,
  stock_receive_date date,
  last_restocked_date date,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  is_discontinued boolean,
  brand text,
  total_quantity integer,
  has_variants boolean,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  WITH filtered_items AS (
    SELECT
      i.id,
      i.name,
      i.quantity_available,
      i.cost_price,
      i.selling_price,
      i.store_id,
      i.category_id,
      i.supplier_id,
      i.stock_receive_date,
      i.last_restocked_date,
      i.created_at,
      i.updated_at,
      i.is_discontinued,
      i.brand,
      -- Calculate total quantity (item + all variants)
      (
        i.quantity_available +
        COALESCE(
          (SELECT SUM(iv.quantity_available)::integer
           FROM public.item_variants iv
           WHERE iv.parent_item_id = i.id AND iv.is_active = true),
          0
        )
      ) as total_quantity,
      -- Check if item has variants
      EXISTS(
        SELECT 1
        FROM public.item_variants iv
        WHERE iv.parent_item_id = i.id AND iv.is_active = true
      ) as has_variants
    FROM public.items i
    WHERE
      (search_term IS NULL OR search_term = '' OR i.name ILIKE '%' || search_term || '%')
      AND (store_id_filter IS NULL OR i.store_id = store_id_filter)
      AND (category_id_filter IS NULL OR i.category_id = category_id_filter)
      AND (
        supplier_id_filter IS NULL
        OR i.supplier_id = supplier_id_filter
        OR EXISTS (
          SELECT 1
          FROM public.item_suppliers isup
          WHERE isup.item_id = i.id
            AND isup.supplier_id = supplier_id_filter
        )
      )
      AND (NOT show_low_stock_only OR i.quantity_available < 5)
  ),
  total AS (
    SELECT COUNT(*) as count FROM filtered_items
  )
  SELECT
    fi.id,
    fi.name,
    fi.quantity_available,
    fi.cost_price,
    fi.selling_price,
    fi.store_id,
    fi.category_id,
    fi.supplier_id,
    fi.stock_receive_date,
    fi.last_restocked_date,
    fi.created_at,
    fi.updated_at,
    fi.is_discontinued,
    fi.brand,
    fi.total_quantity,
    fi.has_variants,
    t.count as total_count
  FROM filtered_items fi
  CROSS JOIN total t
  ORDER BY fi.created_at DESC
  LIMIT page_size
  OFFSET page_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.search_items_enhanced(text, uuid, uuid, uuid, boolean, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_items_enhanced(text, uuid, uuid, uuid, boolean, integer, integer) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
