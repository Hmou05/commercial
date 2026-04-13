-- 1. Fix Box Naming (Integer quantities)
CREATE OR REPLACE FUNCTION fn_sync_box_product() RETURNS TRIGGER AS $$
DECLARE v_simple_name TEXT;
v_box_product_id INTEGER;
v_qty_int INTEGER;
BEGIN v_qty_int := NEW.quantity::INTEGER;
IF (TG_OP = 'INSERT') THEN
SELECT name INTO v_simple_name
FROM products
WHERE id = NEW.simple_product_id;
INSERT INTO products (
        name,
        product_type,
        category_id,
        tax_id,
        buy_price_ht,
        buy_price_ttc,
        pricing,
        sell_price,
        stock_alert,
        created_by
    )
SELECT v_simple_name || ' | ' || v_qty_int || ' unities',
    'composed',
    category_id,
    tax_id,
    0,
    0,
    'fixed',
    sell_price * NEW.quantity,
    0,
    NEW.created_by
FROM products
WHERE id = NEW.simple_product_id
RETURNING id INTO v_box_product_id;
INSERT INTO product_components (kit_product_id, component_product_id, quantity)
VALUES (
        v_box_product_id,
        NEW.simple_product_id,
        NEW.quantity
    );
UPDATE boxes
SET box_product_id = v_box_product_id
WHERE id = NEW.id;
ELSIF (TG_OP = 'UPDATE') THEN IF OLD.quantity != NEW.quantity THEN
SELECT name INTO v_simple_name
FROM products
WHERE id = NEW.simple_product_id;
UPDATE products
SET name = v_simple_name || ' | ' || v_qty_int || ' unities',
    sell_price = (
        SELECT sell_price
        FROM products
        WHERE id = NEW.simple_product_id
    ) * NEW.quantity
WHERE id = NEW.box_product_id;
UPDATE product_components
SET quantity = NEW.quantity
WHERE kit_product_id = NEW.box_product_id
    AND component_product_id = NEW.simple_product_id;
END IF;
ELSIF (TG_OP = 'DELETE') THEN
DELETE FROM products
WHERE id = OLD.box_product_id;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_sync_boxes_on_product_name_change() RETURNS TRIGGER AS $$ BEGIN IF OLD.name != NEW.name THEN
UPDATE products
SET name = NEW.name || ' | ' || b.quantity::INTEGER || ' unities'
FROM boxes b
WHERE products.id = b.box_product_id
    AND b.simple_product_id = NEW.id;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- 2. Partner Versioning (Snapshots)
-- Add columns to document tables
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE sales_delivery_notes
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE sales_invoices
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE sales_returns
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE purchase_delivery_notes
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE purchase_invoices
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
ALTER TABLE purchase_returns
ADD COLUMN IF NOT EXISTS partner_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS partner_address TEXT;
-- Snapshot Trigger Function
CREATE OR REPLACE FUNCTION fn_snapshot_partner_details() RETURNS TRIGGER AS $$ BEGIN -- Sales documents (customers)
    IF TG_TABLE_NAME IN (
        'quotes',
        'sales_delivery_notes',
        'sales_invoices',
        'sales_returns'
    ) THEN
SELECT name,
    address INTO NEW.partner_name,
    NEW.partner_address
FROM customers
WHERE id = NEW.customer_id;
-- Purchase documents (suppliers)
ELSIF TG_TABLE_NAME IN (
    'purchase_orders',
    'purchase_delivery_notes',
    'purchase_invoices',
    'purchase_returns'
) THEN
SELECT name,
    address INTO NEW.partner_name,
    NEW.partner_address
FROM suppliers
WHERE id = NEW.supplier_id;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Attach triggers
DROP TRIGGER IF EXISTS trg_snapshot_quotes ON quotes;
CREATE TRIGGER trg_snapshot_quotes BEFORE
INSERT ON quotes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_sales_dn ON sales_delivery_notes;
CREATE TRIGGER trg_snapshot_sales_dn BEFORE
INSERT ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_sales_inv ON sales_invoices;
CREATE TRIGGER trg_snapshot_sales_inv BEFORE
INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_sales_ret ON sales_returns;
CREATE TRIGGER trg_snapshot_sales_ret BEFORE
INSERT ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_purchase_ord ON purchase_orders;
CREATE TRIGGER trg_snapshot_purchase_ord BEFORE
INSERT ON purchase_orders FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_purchase_dn ON purchase_delivery_notes;
CREATE TRIGGER trg_snapshot_purchase_dn BEFORE
INSERT ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_purchase_inv ON purchase_invoices;
CREATE TRIGGER trg_snapshot_purchase_inv BEFORE
INSERT ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
DROP TRIGGER IF EXISTS trg_snapshot_purchase_ret ON purchase_returns;
CREATE TRIGGER trg_snapshot_purchase_ret BEFORE
INSERT ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
-- 3. Virtual Stock for Boxes
CREATE OR REPLACE VIEW v_products AS
SELECT p.*,
    c.name as category_name,
    t.rate as tax_rate,
    CASE
        WHEN p.product_type = 'composed'
        AND EXISTS (
            SELECT 1
            FROM boxes b
            WHERE b.box_product_id = p.id
        ) THEN (
            SELECT FLOOR(COALESCE(SUM(s.qty), 0) / NULLIF(b.quantity, 0))
            FROM boxes b
                JOIN stock s ON s.product_id = b.simple_product_id
            WHERE b.box_product_id = p.id
            GROUP BY b.quantity
        )
        ELSE (
            SELECT COALESCE(SUM(qty), 0)
            FROM stock
            WHERE product_id = p.id
        )
    END as total_stock
FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN tax t ON p.tax_id = t.id;