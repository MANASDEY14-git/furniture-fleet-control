-- Migration: Fix double stock addition when creating new items with initial stock
-- Description:
--   20261203163500_stock_batches_fifo_analysis.sql replaced apply_stock_adjustment()
--   and accidentally removed the guard for adjustment_type = 'opening_balance'
--   (originally added in 20260728123000_fix_opening_balance_stock_multiplier.sql).
--
--   When a new item is created with initial stock (e.g. 1 pc):
--     1. handle_item_before_insert() zeroes NEW.quantity_available and stashes it.
--     2. handle_item_after_insert() inserts into item_opening_balances.
--     3. sync_item_opening_balance_to_stock() adds opening_quantity to items.quantity_available (+1)
--        AND inserts a stock_adjustments row with adjustment_type = 'opening_balance'.
--     4. apply_stock_adjustment() was ALSO adding quantity_change to items.quantity_available (+1),
--        resulting in 2 pcs instead of 1 pc.
--
--   Fix: Skip updating items/item_variants quantity_available in apply_stock_adjustment()
--   when adjustment_type = 'opening_balance', while still maintaining stock_batches.

CREATE OR REPLACE FUNCTION public.apply_stock_adjustment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_unit_cost numeric := 0;
BEGIN
  IF NEW.adjustment_type = 'opening_balance' THEN
    -- sync_item_opening_balance_to_stock() already updated items.quantity_available.
    -- Only fetch unit_cost for stock_batches tracking.
    IF NEW.variant_id IS NOT NULL THEN
      SELECT COALESCE(cost_price, 0) INTO v_unit_cost
      FROM public.item_variants
      WHERE id = NEW.variant_id;
    ELSIF NEW.item_id IS NOT NULL THEN
      SELECT COALESCE(cost_price, 0) INTO v_unit_cost
      FROM public.items
      WHERE id = NEW.item_id;
    END IF;
  ELSE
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
        CASE WHEN NEW.adjustment_type = 'opening_balance' THEN 'opening_balance' ELSE 'adjustment' END,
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
