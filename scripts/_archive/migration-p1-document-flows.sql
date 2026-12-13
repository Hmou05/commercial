-- Migration P1 (document flows & stock functions) — ARCHIVED 2026-12-13.
-- Every statement here has been merged into scripts/schema.sql; for a fresh
-- install this file is NOT needed. Kept as the upgrade path for a database
-- created before 2026-12-13: run once against an EXISTING database.
--
-- 1. sales_returns gains a status column (drives stock application on
--    validation); purchase_returns loses the never-written return_id column.
-- 2. Replaces the stock upsert helpers: PostgreSQL evaluates CHECK
--    constraints on the pre-arbitration tuple, so INSERT ... ON CONFLICT
--    with a negative delta fails stock_qty_check before the conflict branch
--    runs. Both functions now update first and insert only when absent.
-- 3. Adds the document-header stock trigger set (apply on validation,
--    reverse on un-validation, kit expansion, WAC on purchase intake).

ALTER TABLE sales_returns
  ADD COLUMN IF NOT EXISTS status delivery_note_status NOT NULL DEFAULT 'draft';

ALTER TABLE purchase_returns
  DROP COLUMN IF EXISTS return_id;

CREATE OR REPLACE FUNCTION fn_apply_item_movement(
        p_product_id INTEGER,
        p_warehouse_id INTEGER,
        p_signed_qty NUMERIC,
        p_source stock_movement_source,
        p_reference_id INTEGER,
        p_unit_price NUMERIC DEFAULT NULL
    ) RETURNS VOID AS $$
DECLARE v_product_type product_type;
v_qty NUMERIC := ABS(p_signed_qty);
v_sign INTEGER := SIGN(p_signed_qty);
comp RECORD;
BEGIN
    IF p_warehouse_id IS NULL OR v_qty = 0 THEN
        RETURN;
    END IF;
SELECT product_type INTO v_product_type
FROM products
WHERE id = p_product_id;
IF v_product_type IS NULL OR v_product_type = 'service' THEN RETURN;
END IF;
-- Purchase intake recomputes the weighted average cost.
IF v_sign = 1 AND p_source = 'purchase' AND p_unit_price IS NOT NULL THEN
    PERFORM fn_calculate_wac(p_product_id, v_qty, p_unit_price);
END IF;
-- Kits expand into their components (recursively).
IF v_product_type = 'composed' THEN FOR comp IN
SELECT component_product_id,
    quantity
FROM product_components
WHERE kit_product_id = p_product_id LOOP
PERFORM fn_apply_item_movement(comp.component_product_id,
            p_warehouse_id,
            v_qty * comp.quantity * v_sign,
            p_source,
            p_reference_id,
            p_unit_price);
END LOOP;
RETURN;
END IF;
-- Update first, insert only when the row does not exist yet (see header).
UPDATE stock
SET qty = qty + p_signed_qty
WHERE product_id = p_product_id AND warehouse_id = p_warehouse_id;
IF NOT FOUND THEN
    INSERT INTO stock (product_id, warehouse_id, qty)
    VALUES (p_product_id, p_warehouse_id, p_signed_qty);
END IF;
INSERT INTO stock_movements (
        warehouse_id,
        product_id,
        qty,
        type,
        source,
        reference_id
    )
VALUES (
        p_warehouse_id,
        p_product_id,
        v_qty,
        CASE
            WHEN v_sign = 1 THEN 'in'::stock_movement_type
            ELSE 'out'::stock_movement_type
        END,
        p_source,
        p_reference_id
    );
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_apply_document_items(
        p_table TEXT,
        p_doc_id INTEGER,
        p_factor INTEGER,
        p_apply BOOLEAN
    ) RETURNS VOID AS $$
DECLARE v_dir INTEGER := CASE WHEN p_apply THEN p_factor ELSE - p_factor END;
v_src stock_movement_source := CASE WHEN p_factor = 1 THEN 'purchase'::stock_movement_source ELSE 'sale'::stock_movement_source END;
r RECORD;
BEGIN IF p_table = 'sales_delivery_notes' THEN FOR r IN SELECT sdn.warehouse_id,
        sdi.product_id,
        sdi.qty,
        sdi.price,
        sdi.id AS item_id
FROM sales_delivery_note_items sdi
JOIN sales_delivery_notes sdn ON sdn.id = sdi.delivery_note_id
WHERE sdi.delivery_note_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id, r.price);
END LOOP;
ELSIF p_table = 'sales_returns' THEN FOR r IN SELECT sr.warehouse_id,
        sri.product_id,
        sri.qty,
        sri.price,
        sri.id AS item_id
FROM sales_return_items sri
JOIN sales_returns sr ON sr.id = sri.return_id
WHERE sri.return_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id, r.price);
END LOOP;
ELSIF p_table = 'purchase_delivery_notes' THEN FOR r IN SELECT pdn.warehouse_id,
        pdni.product_id,
        pdni.qty,
        pdni.price,
        pdni.id AS item_id
FROM purchase_delivery_note_items pdni
JOIN purchase_delivery_notes pdn ON pdn.id = pdni.delivery_note_id
WHERE pdni.delivery_note_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id, r.price);
END LOOP;
ELSIF p_table = 'purchase_returns' THEN FOR r IN SELECT pr.warehouse_id,
        pri.product_id,
        pri.qty,
        pri.price,
        pri.id AS item_id
FROM purchase_return_items pri
JOIN purchase_returns pr ON pr.id = pri.return_id
WHERE pri.return_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id, r.price);
END LOOP;
END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_apply_document_stock_header() RETURNS TRIGGER AS $$
DECLARE v_factor INTEGER;
v_applied TEXT;
BEGIN
    IF OLD.status = NEW.status THEN
        RETURN NULL;
    END IF;
CASE TG_TABLE_NAME WHEN 'sales_delivery_notes' THEN v_factor := -1;
v_applied := 'validated';
WHEN 'sales_returns' THEN v_factor := 1;
v_applied := 'validated';
WHEN 'purchase_delivery_notes' THEN v_factor := 1;
v_applied := 'received';
WHEN 'purchase_returns' THEN v_factor := -1;
v_applied := 'validated';
ELSE RETURN NULL;
END CASE;
IF NEW.status::text = v_applied THEN
    PERFORM fn_apply_document_items(TG_TABLE_NAME, NEW.id, v_factor, TRUE);
ELSIF OLD.status::text = v_applied THEN
    PERFORM fn_apply_document_items(TG_TABLE_NAME, NEW.id, v_factor, FALSE);
END IF;
RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_stock_hdr_sales_dn ON sales_delivery_notes;
CREATE TRIGGER trg_stock_hdr_sales_dn AFTER
UPDATE OF status ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
DROP TRIGGER IF EXISTS trg_stock_hdr_sales_ret ON sales_returns;
CREATE TRIGGER trg_stock_hdr_sales_ret AFTER
UPDATE OF status ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
DROP TRIGGER IF EXISTS trg_stock_hdr_purchase_dn ON purchase_delivery_notes;
CREATE TRIGGER trg_stock_hdr_purchase_dn AFTER
UPDATE OF status ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
DROP TRIGGER IF EXISTS trg_stock_hdr_purchase_ret ON purchase_returns;
CREATE TRIGGER trg_stock_hdr_purchase_ret AFTER
UPDATE OF status ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();

-- 4. Fix the pre-existing item-row stock sync (same CHECK-before-conflict
-- pitfall: negative deltas failed stock_qty_check even when the updated row
-- would be valid).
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
-- Handle Composed Products (Kits)
IF v_product_type = 'composed' THEN FOR v_comp IN
SELECT component_product_id,
    quantity
FROM product_components
WHERE kit_product_id = v_item.product_id LOOP
UPDATE stock
SET qty = qty + (v_item.qty * v_comp.quantity * v_factor)
WHERE product_id = v_comp.component_product_id
    AND warehouse_id = v_warehouse_id;
IF NOT FOUND THEN
    INSERT INTO stock (product_id, warehouse_id, qty)
    VALUES (v_comp.component_product_id, v_warehouse_id, v_item.qty * v_comp.quantity * v_factor);
END IF;
END LOOP;
RETURN v_item;
ELSIF v_product_type = 'service' THEN RETURN v_item;
END IF;
-- Handle Simple Products
IF (TG_OP = 'INSERT') THEN IF v_factor = 1 THEN PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price);
END IF;
-- Update-then-insert: CHECK constraints are evaluated on the
-- pre-arbitration tuple, so INSERT ... ON CONFLICT with a negative
-- delta fails stock_qty_check before the conflict branch runs.
UPDATE stock
SET qty = qty + (NEW.qty * v_factor)
WHERE product_id = NEW.product_id
    AND warehouse_id = v_warehouse_id;
IF NOT FOUND THEN
    INSERT INTO stock (product_id, warehouse_id, qty)
    VALUES (NEW.product_id, v_warehouse_id, NEW.qty * v_factor);
END IF;
-- Mirror movement
INSERT INTO stock_movements (
        warehouse_id,
        product_id,
        qty,
        type,
        source,
        reference_id
    )
VALUES (
        v_warehouse_id,
        NEW.product_id,
        NEW.qty,
        CASE
            WHEN v_factor = 1 THEN 'in'::stock_movement_type
            ELSE 'out'::stock_movement_type
        END,
        CASE
            WHEN v_factor = 1 THEN 'purchase'::stock_movement_source
            ELSE 'sale'::stock_movement_source
        END,
        v_item.id
    );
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
