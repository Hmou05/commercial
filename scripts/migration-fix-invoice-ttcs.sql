-- Repair migration: invoices created FROM delivery notes carried double tax.
--
-- sales_delivery_note_items.total stores the line TTC, while
-- sales_invoice_items.total stores HT. The DN→invoice copy used to carry the
-- TTC value into the invoice items and then apply the product tax rate a
-- second time when recomputing header totals (a 120 MAD DN became a 144 MAD
-- invoice at 20%).
--
-- This script is idempotent and safe to re-run:
--   1. normalizes every sales_invoice_items.total to HT (qty × price) —
--      direct-invoice items already hold this value;
--   2. recomputes every sales invoice header (total_ht / total_tva /
--      total_ttc) from its items and each product's current tax rate;
--   3. recomputes invoice payment status from the corrected totals.
--
-- Run once against the existing database:
--   psql "$DATABASE_URL" -f scripts/migration-fix-invoice-ttcs.sql

BEGIN;

-- 1. Normalize item totals to HT
UPDATE sales_invoice_items
SET total = qty * price
WHERE total <> qty * price;

-- 2. Recompute invoice headers from items
UPDATE sales_invoices i
SET
  total_ht  = COALESCE((SELECT SUM(sii.qty * sii.price) FROM sales_invoice_items sii WHERE sii.invoice_id = i.id), 0),
  total_tva = COALESCE((
      SELECT SUM(sii.qty * sii.price * COALESCE(t.rate, 0) / 100)
      FROM sales_invoice_items sii
      JOIN products p ON p.id = sii.product_id
      LEFT JOIN tax t ON p.tax_id = t.id
      WHERE sii.invoice_id = i.id
    ), 0),
  total_ttc = COALESCE((
      SELECT SUM(sii.qty * sii.price * (1 + COALESCE(t.rate, 0) / 100))
      FROM sales_invoice_items sii
      JOIN products p ON p.id = sii.product_id
      LEFT JOIN tax t ON p.tax_id = t.id
      WHERE sii.invoice_id = i.id
    ), 0);

-- 3. Reconcile payment status with the corrected totals
UPDATE sales_invoices
SET status = CASE
  WHEN amount_paid >= total_ttc THEN 'paid'::invoice_status
  WHEN amount_paid > 0 THEN 'partial'::invoice_status
  ELSE 'unpaid'::invoice_status
END;

COMMIT;
