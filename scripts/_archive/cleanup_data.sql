-- CLEANUP SCRIPT (Hierarchy-aware)
-- 1. Sales Document Items
DELETE FROM sales_invoice_items
WHERE invoice_id IN (
        SELECT id
        FROM sales_invoices
        WHERE created_by IS NULL
    );
DELETE FROM sales_delivery_note_items
WHERE delivery_note_id IN (
        SELECT id
        FROM sales_delivery_notes
        WHERE created_by IS NULL
    );
DELETE FROM sales_return_items
WHERE return_id IN (
        SELECT id
        FROM sales_returns
        WHERE created_by IS NULL
    );
DELETE FROM quote_items
WHERE quote_id IN (
        SELECT id
        FROM quotes
        WHERE created_by IS NULL
    );
-- 2. Sales Payments
DELETE FROM customer_payments
WHERE created_by IS NULL;
-- 3. Sales Documents
DELETE FROM sales_invoices
WHERE created_by IS NULL;
DELETE FROM sales_delivery_notes
WHERE created_by IS NULL;
DELETE FROM sales_returns
WHERE created_by IS NULL;
DELETE FROM quotes
WHERE created_by IS NULL;
-- 4. Purchase Document Items
DELETE FROM purchase_invoice_items
WHERE invoice_id IN (
        SELECT id
        FROM purchase_invoices
        WHERE created_by IS NULL
    );
DELETE FROM purchase_delivery_note_items
WHERE delivery_note_id IN (
        SELECT id
        FROM purchase_delivery_notes
        WHERE created_by IS NULL
    );
DELETE FROM purchase_return_items
WHERE return_id IN (
        SELECT id
        FROM purchase_returns
        WHERE created_by IS NULL
    );
DELETE FROM purchase_order_items
WHERE order_id IN (
        SELECT id
        FROM purchase_orders
        WHERE created_by IS NULL
    );
-- 5. Purchase Payments
DELETE FROM supplier_payments
WHERE created_by IS NULL;
-- 6. Purchase Documents
DELETE FROM purchase_invoices
WHERE created_by IS NULL;
DELETE FROM purchase_delivery_notes
WHERE created_by IS NULL;
DELETE FROM purchase_returns
WHERE created_by IS NULL;
DELETE FROM purchase_orders
WHERE created_by IS NULL;
-- 7. Inventory & Movements
DELETE FROM stock_movements
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM stock
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
-- 8. Product Definitions
DELETE FROM product_components
WHERE kit_product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    )
    OR component_product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM boxes
WHERE created_by IS NULL
    OR simple_product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    )
    OR box_product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM products
WHERE created_by IS NULL;
-- 9. Partners
DELETE FROM customers
WHERE created_by IS NULL;
DELETE FROM suppliers
WHERE created_by IS NULL;