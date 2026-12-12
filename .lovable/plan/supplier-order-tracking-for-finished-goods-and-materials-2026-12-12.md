# Supplier order tracking for finished goods and materials

## Goal
Give the Purchasing Hub one place to track supplier orders from placement through partial or complete receipt, covering both finished inventory items and raw materials. Per the user's choice, stock increases only when goods are actually received.

## Confirmed current state
- The existing “Purchase Orders” view is a received-purchase history: its entries are shown as completed and are written to `purchases`, whose insert triggers update finished-item stock and the supplier ledger.
- Materials are recorded separately in `material_purchases`; its insert triggers update material stock and supplier ledger. The table currently has no rows.
- There is no dedicated supplier-order lifecycle table. The current schema has 74 active finished-item purchase records, but no placed/partially-received order records to track.
- Both existing receipt tables are store-scoped by their current access policies. New order records and receipt actions must preserve store isolation.

## Plan
1. Add a real “Supplier Orders” page in the Purchasing Hub. Keep the existing purchase history intact and relabel it “Received Purchases” so users can distinguish an order they have placed from goods already received.
2. Create supplier orders for one supplier and one store, with a generated internal order number, order date, optional expected date, optional supplier reference and notes. Each order can contain finished items/variants, raw materials, or both; lines record quantity ordered and agreed unit cost.
3. Use these statuses: Draft, Ordered, Partially Received, Received, and Cancelled. Show outstanding quantity per line and highlight overdue orders. Keep open orders visible regardless of the currently selected financial year so an older order cannot disappear while still outstanding.
4. When a finished-item or material purchase bill is recorded, match each bill line to an outstanding supplier-order line for the same supplier, item/material, and variant. Automatically link it when exactly one open line matches; when several match, ask the user to choose. The bill line is the receipt: its quantity reduces the outstanding quantity, partial receipts leave the balance open, and later bills can complete it. Unmatched bill lines remain ordinary purchases.
5. Link matched bill lines to their supplier-order lines and write each actual receipt exactly once through the existing inventory/accounting pathways. Do not add a separate stock movement for the linked order. Saving a draft or marking an order placed does not change stock or supplier balances; actual bill quantities do.
6. Build a unified list and detail view: filter by supplier, store, item/material, status, expected-date range, and overdue state; show ordered, received, outstanding, and value figures. Provide mobile cards and desktop table, plus summary counts for open, overdue, and partially received orders.
7. Preserve store access boundaries in database policies and every write operation. Make receiving transactional so the order line, receipt record, resulting stock, and supplier-ledger changes succeed or fail together. Keep cancelled orders and past receipts visible for audit; cancellation must not erase or reverse goods already received.
8. Verify the complete flow for both inventory types: placement does not change stock/payables; matched bill lines update only received quantities once; partial bills leave an outstanding balance; later bills complete the order; mixed-item/material orders work; cancellation preserves prior receipts; over-receipt and cross-store actions are rejected; supplier balances reflect receipts, not unreceived commitments.

## Technical details
- Add a store-scoped `supplier_orders` header and `supplier_order_lines` table, with a line kind distinguishing a finished item from a material. Use an atomic receive operation that validates store access and locks the relevant order while checking remaining quantities.
- Add a nullable source-line reference to the existing finished-item and material receipt records. Preserve the existing receipt triggers and supplier-ledger accounting rather than creating a second stock or payable calculation.
- Apply schema changes through a Supabase migration with explicit grants and RLS. Use authenticated, store-access-scoped policies; validate the same store boundary inside the receive operation.
- Keep the existing supplier-ledger and inventory history behavior. Do not add supplier email/WhatsApp sending or payment processing in this scope.

## Assumptions
- One supplier order belongs to one supplier and one store, but it may include both finished goods and materials.
- Supplier invoices and supplier payments remain tied to actual received purchases and the existing payment workflow; placing an order alone is not a payable.
- Existing purchase rows remain historical receipts; do not fabricate supplier orders for those older records.
