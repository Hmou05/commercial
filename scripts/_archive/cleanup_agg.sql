-- AGGRESSIVE CLEANUP SCRIPT (Deletes everything related to sample products/partners)
-- 1. Lines in Sales documents that point to sample products
DELETE FROM sales_invoice_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM sales_delivery_note_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM sales_return_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM quote_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
-- 2. Lines in Purchase documents that point to sample products
DELETE FROM purchase_invoice_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM purchase_delivery_note_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM purchase_return_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
DELETE FROM purchase_order_items
WHERE product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
-- 3. Documents themselves if they have no created_by or point to sample partners
DELETE FROM sales_invoices
WHERE created_by IS NULL
    OR customer_id IN (
        SELECT id
        FROM customers
        WHERE created_by IS NULL
    );
DELETE FROM sales_delivery_notes
WHERE created_by IS NULL
    OR customer_id IN (
        SELECT id
        FROM customers
        WHERE created_by IS NULL
    );
DELETE FROM sales_returns
WHERE created_by IS NULL
    OR customer_id IN (
        SELECT id
        FROM customers
        WHERE created_by IS NULL
    );
DELETE FROM quotes
WHERE created_by IS NULL
    OR customer_id IN (
        SELECT id
        FROM customers
        WHERE created_by IS NULL
    );
DELETE FROM purchase_invoices
WHERE created_by IS NULL
    OR supplier_id IN (
        SELECT id
        FROM suppliers
        WHERE created_by IS NULL
    );
DELETE FROM purchase_delivery_notes
WHERE created_by IS NULL
    OR supplier_id IN (
        SELECT id
        FROM suppliers
        WHERE created_by IS NULL
    );
DELETE FROM purchase_returns
WHERE created_by IS NULL
    OR supplier_id IN (
        SELECT id
        FROM suppliers
        WHERE created_by IS NULL
    );
DELETE FROM purchase_orders
WHERE created_by IS NULL
    OR supplier_id IN (
        SELECT id
        FROM suppliers
        WHERE created_by IS NULL
    );
-- 4. Payments
DELETE FROM customer_payments
WHERE created_by IS NULL
    OR invoice_id NOT IN (
        SELECT id
        FROM sales_invoices
    );
DELETE FROM supplier_payments
WHERE created_by IS NULL
    OR invoice_id NOT IN (
        SELECT id
        FROM purchase_invoices
    );
-- 5. Inventory Items & Movements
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
-- 6. Product Compositions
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
WHERE simple_product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    )
    OR box_product_id IN (
        SELECT id
        FROM products
        WHERE created_by IS NULL
    );
-- 7. Parent Products
DELETE FROM products
WHERE created_by IS NULL;
-- 8. Partners
DELETE FROM customers
WHERE created_by IS NULL;
DELETE FROM suppliers
WHERE created_by IS NULL;