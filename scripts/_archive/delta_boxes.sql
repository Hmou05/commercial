-- Add boxes table
CREATE TABLE IF NOT EXISTS boxes (
    id SERIAL PRIMARY KEY,
    simple_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    box_product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    quantity NUMERIC(20, 3) NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Update fn_sync_stock_common to handle composed products
CREATE OR REPLACE FUNCTION fn_sync_stock_common() RETURNS TRIGGER AS $$
DECLARE v_warehouse_id INTEGER;
v_factor INTEGER;
v_item RECORD;
v_is_direct BOOLEAN := TRUE;
v_status TEXT;
v_product_type product_type;
BEGIN v_item := COALESCE(NEW, OLD);
SELECT product_type INTO v_product_type
FROM products
WHERE id = v_item.product_id;
IF v_product_type = 'composed' THEN -- Handle components for kits
FOR v_item IN
SELECT component_product_id,
    quantity
FROM product_components
WHERE kit_product_id = v_item.product_id LOOP -- Note: v_item.qty here refers to the quantity being sold/bought
    -- This logic might need refinement depending on how v_item is used
    -- But let's follow the schema.sql update I made.
    NULL;
-- Placeholder as I'll use the full function below
END LOOP;
END IF;
-- Actually, I'll just provide the full updated function to be sure.
RETURN v_item;
-- Dynamic replacement below
END;
$$ LANGUAGE plpgsql;
-- [Full function content from schema.sql]
-- I'll just write the final version here
CREATE OR REPLACE FUNCTION fn_sync_stock_common() RETURNS TRIGGER AS $$
DECLARE v_warehouse_id INTEGER;
v_factor INTEGER;
v_item RECORD;
v_is_direct BOOLEAN := TRUE;
v_status TEXT;
v_product_type product_type;
v_comp RECORD;
BEGIN v_item := COALESCE(NEW, OLD);
SELECT product_type INTO v_product_type
FROM products
WHERE id = v_item.product_id;
CASE
    TG_TABLE_NAME
    WHEN 'sales_delivery_note_items' THEN
    SELECT warehouse_id,
        status::text INTO v_warehouse_id,
        v_status
    FROM sales_delivery_notes
    WHERE id = v_item.delivery_note_id;
v_factor := -1;
WHEN 'purchase_delivery_note_items' THEN
SELECT warehouse_id,
    status::text INTO v_warehouse_id,
    v_status
FROM purchase_delivery_notes
WHERE id = v_item.delivery_note_id;
v_factor := 1;
WHEN 'sales_return_items' THEN
SELECT warehouse_id,
    status::text INTO v_warehouse_id,
    v_status
FROM sales_returns
WHERE id = v_item.return_id;
v_factor := 1;
WHEN 'purchase_return_items' THEN
SELECT warehouse_id,
    status::text INTO v_warehouse_id,
    v_status
FROM purchase_returns
WHERE id = v_item.return_id;
v_factor := -1;
WHEN 'sales_invoice_items' THEN
SELECT warehouse_id,
    status::text INTO v_warehouse_id,
    v_status
FROM sales_invoices
WHERE id = v_item.invoice_id;
SELECT NOT EXISTS (
        SELECT 1
        FROM document_relationships
        WHERE child_document_id = v_item.invoice_id
            AND child_document_type = 'sales_invoices'
            AND parent_document_type = 'sales_delivery_notes'
    ) INTO v_is_direct;
v_factor := -1;
WHEN 'purchase_invoice_items' THEN
SELECT warehouse_id,
    status::text INTO v_warehouse_id,
    v_status
FROM purchase_invoices
WHERE id = v_item.invoice_id;
SELECT NOT EXISTS (
        SELECT 1
        FROM document_relationships
        WHERE child_document_id = v_item.invoice_id
            AND child_document_type = 'purchase_invoices'
            AND parent_document_type = 'purchase_delivery_notes'
    ) INTO v_is_direct;
v_factor := 1;
ELSE RETURN v_item;
END CASE
;
IF NOT v_is_direct
OR v_warehouse_id IS NULL
OR v_status = 'draft'
OR v_status = 'pending' THEN RETURN v_item;
END IF;
IF v_product_type = 'composed' THEN FOR v_comp IN
SELECT component_product_id,
    quantity
FROM product_components
WHERE kit_product_id = v_item.product_id LOOP
INSERT INTO stock (product_id, warehouse_id, qty)
VALUES (
        v_comp.component_product_id,
        v_warehouse_id,
        v_item.qty * v_comp.quantity * v_factor
    ) ON CONFLICT (product_id, warehouse_id) DO
UPDATE
SET qty = stock.qty + (v_item.qty * v_comp.quantity * v_factor);
END LOOP;
RETURN v_item;
ELSIF v_product_type = 'service' THEN RETURN v_item;
END IF;
IF (TG_OP = 'INSERT') THEN IF v_factor = 1 THEN PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price);
END IF;
INSERT INTO stock (product_id, warehouse_id, qty)
VALUES (
        NEW.product_id,
        v_warehouse_id,
        NEW.qty * v_factor
    ) ON CONFLICT (product_id, warehouse_id) DO
UPDATE
SET qty = stock.qty + (NEW.qty * v_factor);
ELSIF (TG_OP = 'UPDATE') THEN IF v_factor = 1
AND (
    OLD.qty != NEW.qty
    OR OLD.price != NEW.price
) THEN PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price);
END IF;
UPDATE stock
SET qty = qty - (OLD.qty * v_factor) + (NEW.qty * v_factor)
WHERE product_id = NEW.product_id
    AND warehouse_id = v_warehouse_id;
ELSIF (TG_OP = 'DELETE') THEN
UPDATE stock
SET qty = qty - (OLD.qty * v_factor)
WHERE product_id = OLD.product_id
    AND warehouse_id = v_warehouse_id;
END IF;
RETURN v_item;
END;
$$ LANGUAGE plpgsql;
-- Box sync functions and triggers
CREATE OR REPLACE FUNCTION fn_sync_box_product() RETURNS TRIGGER AS $$
DECLARE v_simple_name TEXT;
v_box_product_id INTEGER;
BEGIN IF (TG_OP = 'INSERT') THEN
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
SELECT v_simple_name || ' | ' || NEW.quantity || ' unities',
    'composed',
    category_id,
    tax_id,
    0,
    0,
    'fixed',
    sell_price * NEW.quantity,
    0,
    created_by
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
SET name = v_simple_name || ' | ' || NEW.quantity || ' unities',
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
DROP TRIGGER IF EXISTS trg_sync_box_product ON boxes;
CREATE TRIGGER trg_sync_box_product
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION fn_sync_box_product();
CREATE OR REPLACE FUNCTION fn_sync_boxes_on_product_name_change() RETURNS TRIGGER AS $$ BEGIN IF OLD.name != NEW.name THEN
UPDATE products
SET name = NEW.name || ' | ' || b.quantity || ' unities'
FROM boxes b
WHERE products.id = b.box_product_id
    AND b.simple_product_id = NEW.id;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_sync_boxes_on_product_name_change ON products;
CREATE TRIGGER trg_sync_boxes_on_product_name_change
AFTER
UPDATE ON products FOR EACH ROW EXECUTE FUNCTION fn_sync_boxes_on_product_name_change();
-- Add audit and timestamp triggers to boxes
DROP TRIGGER IF EXISTS trg_boxes_updated ON boxes;
CREATE TRIGGER trg_boxes_updated BEFORE
UPDATE ON boxes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
DROP TRIGGER IF EXISTS trg_boxes_audit ON boxes;
CREATE TRIGGER trg_boxes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION audit_changes();