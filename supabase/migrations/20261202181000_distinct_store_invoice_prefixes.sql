-- ==============================================================================
-- Migration: 20261202181000_distinct_store_invoice_prefixes.sql
-- Description:
--   Assign distinct GST invoice_prefix values per store so per-store
--   invoice_sequences do not collide on sales_orders_invoice_number_key.
-- ==============================================================================

UPDATE public.stores
SET invoice_prefix = 'BF'
WHERE id = '4cef7908-037e-435e-acf6-89d35a81f965'; -- BIJOY FURNISHERS

UPDATE public.stores
SET invoice_prefix = 'BCF'
WHERE id = '0b429fb8-d1f5-44b9-8605-d6132315b40c'; -- BIJOY&CHARU FURNISHERS

UPDATE public.stores
SET invoice_prefix = 'EF'
WHERE id = '8678023f-ec3d-4461-a3aa-b8dd84579f3b'; -- EASTERN FURNISHERS

UPDATE public.stores
SET invoice_prefix = 'TS'
WHERE id = '00000000-0000-0000-0000-000000000002'; -- Test Store
