DROP POLICY "Store members can add lines to draft supplier orders" ON public.supplier_order_lines;
CREATE POLICY "Store members can add lines to draft supplier orders" ON public.supplier_order_lines
  FOR INSERT TO authenticated
  WITH CHECK (
    public.user_has_store_access(supplier_order_lines.store_id)
    AND EXISTS (
      SELECT 1
      FROM public.supplier_orders so
      WHERE so.id = supplier_order_lines.supplier_order_id
        AND so.store_id = supplier_order_lines.store_id
        AND so.status = 'draft'
    )
  );