-- 1. Enum update handled separately
-- 2. Update fn_sync_box_product trigger function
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
    'box',
    -- Changed from 'composed'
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
-- Removed the INSERT into product_components to stop it being a "kit"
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
-- Note: We don't update product_components anymore as it's not a kit
END IF;
ELSIF (TG_OP = 'DELETE') THEN
DELETE FROM products
WHERE id = OLD.box_product_id;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- 3. Update existing boxes to the new type and cleanup
-- Find products that are linked in boxes table
UPDATE products
SET product_type = 'box'
WHERE id IN (
        SELECT box_product_id
        FROM boxes
        WHERE box_product_id IS NOT NULL
    );
-- Remove those box products from product_components
DELETE FROM product_components
WHERE kit_product_id IN (
        SELECT box_product_id
        FROM boxes
        WHERE box_product_id IS NOT NULL
    );
-- 4. Update v_products view to handle the new 'box' type
CREATE OR REPLACE VIEW v_products AS
SELECT p.*,
    c.name as category_name,
    t.rate as tax_rate,
    CASE
        WHEN p.product_type = 'box' THEN (
            SELECT FLOOR(COALESCE(SUM(s.qty), 0) / NULLIF(b.quantity, 0))
            FROM boxes b
                JOIN stock s ON s.product_id = b.simple_product_id
            WHERE b.box_product_id = p.id
            GROUP BY b.quantity
        )
        WHEN p.product_type = 'composed' THEN (
            -- Keep aggregated stock for kits if they have components
            SELECT COALESCE(SUM(qty), 0)
            FROM stock
            WHERE product_id = p.id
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