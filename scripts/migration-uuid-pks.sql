-- UUID PK migration — one-shot, in-place conversion of commercial_db.
--
-- Converts every public table's integer serial `id` primary key and every
-- integer FK column to UUID v4, preserving all rows. Runs fully inside one
-- transaction; any assertion failure rolls the whole thing back, so a failed
-- run leaves the database exactly as it was.
--
-- What it keeps for archaeology (in schema migration_archive):
--   migration_id_map      — old integer id <-> new uuid, per table
--   migration_tables      — every table that had a serial id PK
--   migration_fk_defs     — captured foreign-key definitions
--   migration_view_defs   — captured view definitions
--   migration_trigger_defs— captured UPDATE OF-column triggers
--   migration_row_counts  — before/after row counts per table
--
-- Polymorphic id columns become TEXT (they already stored bare numbers; the
-- triggers now write uuid text): audit_logs.record_id,
-- stock_movements.reference_id, notification.related_entity_id,
-- scheduled_notifications.related_entity_id. document_relationships
-- parent/child ids remap through (parent_document_type, id) -> uuid.
--
-- Run:  psql -v ON_ERROR_STOP=1 -f scripts/migration-uuid-pks.sql
-- Preconditions: backup taken (pg_dump -Fc), dev server stopped.
-- Rollback: restore from the dump; nothing is touched until COMMIT succeeds.
-- Applied to commercial_db on 2026-12-22; kept as the record of the
-- conversion. The trigger-function section is copied verbatim from
-- scripts/schema.sql at generation time.

\set ON_ERROR_STOP on
SET lock_timeout = '30s';
SET statement_timeout = 0;

BEGIN;

CREATE SCHEMA IF NOT EXISTS migration_archive;

-- Refuse to run twice (or against an already-converted database).
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_constraint pk ON pk.conrelid = c.oid AND pk.contype = 'p' AND cardinality(pk.conkey) = 1
        CROSS JOIN LATERAL unnest(pk.conkey) k(k)
        JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = k.k
             AND a.attname = 'id' AND NOT a.attisdropped
        WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace
          AND a.atttypid IN ('int4'::regtype, 'int8'::regtype, 'int2'::regtype)
    ) THEN
        RAISE EXCEPTION 'no integer id PK found — the database is already converted?';
    END IF;
END $$;

-- ---------------------------------------------------------------- captures
DROP TABLE IF EXISTS migration_archive.migration_fk_defs;
DROP TABLE IF EXISTS migration_archive.migration_view_defs;
DROP TABLE IF EXISTS migration_archive.migration_row_counts;
DROP TABLE IF EXISTS migration_archive.migration_id_map;
DROP TABLE IF EXISTS migration_archive.migration_tables;
DROP TABLE IF EXISTS migration_archive.migration_trigger_defs;

CREATE TABLE migration_archive.migration_id_map (
    tbl    text   NOT NULL,
    old_id bigint NOT NULL,
    new_id uuid   NOT NULL,
    CONSTRAINT migration_id_map_pkey PRIMARY KEY (tbl, old_id)
);
CREATE INDEX migration_id_map_by_new ON migration_archive.migration_id_map (tbl, new_id);

CREATE TABLE migration_archive.migration_fk_defs (
    ord     int  NOT NULL,
    conname text NOT NULL,
    tbl     text NOT NULL,
    col     text NOT NULL,
    ref_tbl text NOT NULL,
    def     text NOT NULL
);

CREATE TABLE migration_archive.migration_view_defs (
    ord      int  NOT NULL,
    viewname text NOT NULL,
    def      text NOT NULL
);

CREATE TABLE migration_archive.migration_row_counts (
    tbl          text   PRIMARY KEY,
    before_count bigint NOT NULL,
    after_count  bigint
);

CREATE TABLE migration_archive.migration_tables (tbl text PRIMARY KEY);

CREATE TABLE migration_archive.migration_trigger_defs (
    ord    int  NOT NULL,
    tgname text NOT NULL,
    tbl    text NOT NULL,
    def    text NOT NULL
);

-- Row counts before. audit_logs is allowed to grow afterwards (the payment
-- backfill fires its audit trigger).
DO $$
DECLARE r record; n bigint;
BEGIN
    FOR r IN SELECT table_name FROM information_schema.tables
             WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    LOOP
        EXECUTE format('SELECT count(*) FROM public.%I', r.table_name) INTO n;
        INSERT INTO migration_archive.migration_row_counts (tbl, before_count) VALUES (r.table_name, n);
    END LOOP;
END $$;

-- Tables with a single-column integer `id` PK: the conversion set. Kept as a
-- table because empty tables produce no map entries yet still need converting.
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT c.relname AS tbl
        FROM pg_class c
        JOIN pg_constraint pk ON pk.conrelid = c.oid AND pk.contype = 'p' AND cardinality(pk.conkey) = 1
        CROSS JOIN LATERAL unnest(pk.conkey) k(k)
        JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = k.k AND a.attname = 'id' AND NOT a.attisdropped
        JOIN pg_type ty ON ty.oid = a.atttypid
        WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace
          AND ty.typname IN ('int4', 'int8', 'int2')
    LOOP
        INSERT INTO migration_archive.migration_tables (tbl) VALUES (r.tbl) ON CONFLICT (tbl) DO NOTHING;
    END LOOP;
END $$;

-- Old integer id <-> new uuid map: one entry per row of every non-empty
-- serial-id table (empty tables get no entries; they remain in migration_tables).
DO $$
DECLARE r record; n bigint;
BEGIN
    FOR r IN SELECT tbl FROM migration_archive.migration_tables ORDER BY tbl LOOP
        EXECUTE format(
            'INSERT INTO migration_archive.migration_id_map (tbl, old_id, new_id)
             SELECT %L, id, gen_random_uuid() FROM public.%I', r.tbl, r.tbl);
    END LOOP;
    SELECT count(*) INTO n FROM migration_archive.migration_id_map;
    RAISE NOTICE 'id map entries: %', n;
END $$;

-- From here on every row rewrite is mechanical (identity swaps, receipt
-- numbering backfill): turn off USER triggers so stock sync, WAC repricing,
-- audit rows, timestamps and status recompute do not fire. Internal/identity
-- triggers are untouched.
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT table_name FROM information_schema.tables
             WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    LOOP
        EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER USER', r.table_name);
    END LOOP;
END $$;

-- -------------------------------------------------- payment receipt numbers
ALTER TABLE public.customer_payments ADD COLUMN IF NOT EXISTS payment_number integer;
ALTER TABLE public.supplier_payments ADD COLUMN IF NOT EXISTS payment_number integer;

UPDATE public.customer_payments p
  SET payment_number = s.rn
  FROM (SELECT id, row_number() OVER (ORDER BY id, created_at) AS rn FROM public.customer_payments) s
  WHERE s.id = p.id AND p.payment_number IS DISTINCT FROM s.rn;
UPDATE public.supplier_payments p
  SET payment_number = s.rn
  FROM (SELECT id, row_number() OVER (ORDER BY id, created_at) AS rn FROM public.supplier_payments) s
  WHERE s.id = p.id AND p.payment_number IS DISTINCT FROM s.rn;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint
                   WHERE conname = 'customer_payments_payment_number_key'
                     AND conrelid = 'customer_payments'::regclass) THEN
        ALTER TABLE public.customer_payments
            ADD CONSTRAINT customer_payments_payment_number_key UNIQUE (payment_number);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint
                   WHERE conname = 'supplier_payments_payment_number_key'
                     AND conrelid = 'supplier_payments'::regclass) THEN
        ALTER TABLE public.supplier_payments
            ADD CONSTRAINT supplier_payments_payment_number_key UNIQUE (payment_number);
    END IF;
END $$;

CREATE SEQUENCE IF NOT EXISTS public.customer_payments_number_seq START 1;
CREATE SEQUENCE IF NOT EXISTS public.supplier_payments_number_seq START 1;

DO $$
DECLARE mx integer;
BEGIN
    EXECUTE 'SELECT max(payment_number) FROM public.customer_payments' INTO mx;
    IF mx IS NULL THEN PERFORM setval('public.customer_payments_number_seq', 1, false);
    ELSE PERFORM setval('public.customer_payments_number_seq', mx, true); END IF;
    EXECUTE 'SELECT max(payment_number) FROM public.supplier_payments' INTO mx;
    IF mx IS NULL THEN PERFORM setval('public.supplier_payments_number_seq', 1, false);
    ELSE PERFORM setval('public.supplier_payments_number_seq', mx, true); END IF;
END $$;

-- ------------------------------------------------------------- drop FKs
DO $$
DECLARE r record;
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint
               WHERE contype = 'f' AND connamespace = 'public'::regnamespace
                 AND (cardinality(conkey) <> 1 OR cardinality(confkey) <> 1)) THEN
        RAISE EXCEPTION 'multi-column foreign key found — extend this migration';
    END IF;

    -- capture (single-column only; guard above)
    FOR r IN
        SELECT row_number() OVER (ORDER BY con.oid) AS ord,
               con.conname,
               con.conrelid::regclass::text AS tbl,
               (SELECT a.attname
                  FROM unnest(con.conkey) k(k)
                  JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.k) AS col,
               con.confrelid::regclass::text AS ref_tbl,
               pg_get_constraintdef(con.oid, false) AS def
        FROM pg_constraint con
        WHERE contype = 'f' AND connamespace = 'public'::regnamespace
    LOOP
        INSERT INTO migration_archive.migration_fk_defs
            VALUES (r.ord, r.conname, r.tbl, r.col, r.ref_tbl, r.def);
    END LOOP;

    -- every FK must target a converted id-PK table
    IF EXISTS (
        SELECT 1 FROM migration_archive.migration_fk_defs f
        WHERE NOT EXISTS (
            SELECT 1 FROM migration_archive.migration_tables m WHERE m.tbl = f.ref_tbl)
    ) THEN
        RAISE EXCEPTION 'FK targets a table outside the id map: %',
            (SELECT string_agg(DISTINCT f.ref_tbl, ', ')
               FROM migration_archive.migration_fk_defs f
              WHERE NOT EXISTS (
                  SELECT 1 FROM migration_archive.migration_tables m WHERE m.tbl = f.ref_tbl));
    END IF;

    FOR r IN SELECT conname, tbl FROM migration_archive.migration_fk_defs ORDER BY ord LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname);
    END LOOP;
END $$;

-- ------------------------------------------------------------- drop views
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT row_number() OVER (ORDER BY viewname) AS ord,
               viewname,
               regexp_replace(
                   pg_get_viewdef(format('public.%I', viewname)::regclass, true),
                   ';\s*$', '') AS def
        FROM pg_views WHERE schemaname = 'public'
    LOOP
        INSERT INTO migration_archive.migration_view_defs VALUES (r.ord, r.viewname, r.def);
    END LOOP;

    FOR r IN SELECT viewname FROM migration_archive.migration_view_defs ORDER BY ord DESC LOOP
        EXECUTE format('DROP VIEW IF EXISTS public.%I CASCADE', r.viewname);
    END LOOP;
END $$;

-- Triggers created with `UPDATE OF column` depend on those columns and block
-- ALTER TYPE: capture and drop, re-created after the conversion.
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT row_number() OVER (ORDER BY t.tgname) AS ord,
               t.tgname,
               c.relname AS tbl,
               pg_get_triggerdef(t.oid, false) AS def
        FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        WHERE NOT t.tgisinternal AND c.relnamespace = 'public'::regnamespace
          AND t.tgattr <> ''
    LOOP
        INSERT INTO migration_archive.migration_trigger_defs VALUES (r.ord, r.tgname, r.tbl, r.def);
        EXECUTE format('DROP TRIGGER %I ON %s', r.tgname, r.tbl);
    END LOOP;
END $$;

-- -------------------------------------------------- convert id primary keys
-- USING expressions cannot contain subqueries, so each column goes through a
-- temporary uuid column: add, backfill from the map, alter type, drop.
DO $$
DECLARE r record; n bigint;
BEGIN
    FOR r IN SELECT tbl FROM migration_archive.migration_tables ORDER BY tbl LOOP
        EXECUTE format('ALTER TABLE public.%I ADD COLUMN __new_id uuid', r.tbl);
        EXECUTE format(
            'UPDATE public.%I SET __new_id = m.new_id
             FROM migration_archive.migration_id_map m
             WHERE m.tbl = %L AND m.old_id = %I.id', r.tbl, r.tbl, r.tbl);
        EXECUTE format('SELECT count(*) FROM public.%I WHERE __new_id IS NULL', r.tbl) INTO n;
        IF n > 0 THEN
            RAISE EXCEPTION 'id map gap on %: % row(s) unmapped', r.tbl, n;
        END IF;
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN __new_id SET NOT NULL', r.tbl);
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id DROP DEFAULT', r.tbl);
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id TYPE uuid USING __new_id', r.tbl);
        EXECUTE format('ALTER TABLE public.%I DROP COLUMN __new_id', r.tbl);
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id SET DEFAULT gen_random_uuid()', r.tbl);
    END LOOP;
END $$;

-- ----------------------------------------------------- convert FK columns
DO $$
DECLARE r record; n bigint; v_notnull boolean; v_dflt text;
BEGIN
    FOR r IN SELECT tbl, col, ref_tbl FROM migration_archive.migration_fk_defs ORDER BY ord LOOP
        SELECT (i.is_nullable = 'NO'), i.column_default
          INTO v_notnull, v_dflt
          FROM information_schema.columns i
         WHERE i.table_schema = 'public' AND i.table_name = r.tbl AND i.column_name = r.col;

        EXECUTE format('ALTER TABLE %s ADD COLUMN __new_fk uuid', r.tbl);
        EXECUTE format(
            'UPDATE %s SET __new_fk = m.new_id
             FROM migration_archive.migration_id_map m
             WHERE m.tbl = %L AND m.old_id = %I.%I', r.tbl, r.ref_tbl, r.tbl, r.col);
        -- FK validity before the drop guarantees every non-null value maps
        IF NOT v_notnull THEN
            EXECUTE format('SELECT count(*) FROM %s WHERE %I IS NOT NULL AND __new_fk IS NULL', r.tbl, r.col) INTO n;
            IF n > 0 THEN
                RAISE EXCEPTION 'FK map gap on %.%: % row(s) unmapped', r.tbl, r.col, n;
            END IF;
        ELSE
            EXECUTE format('ALTER TABLE %s ALTER COLUMN __new_fk SET NOT NULL', r.tbl);
        END IF;
        EXECUTE format('ALTER TABLE %s ALTER COLUMN %I TYPE uuid USING __new_fk', r.tbl, r.col);
        EXECUTE format('ALTER TABLE %s DROP COLUMN __new_fk', r.tbl);
        IF v_dflt IS NOT NULL THEN
            EXECUTE format('ALTER TABLE %s ALTER COLUMN %I SET DEFAULT %s', r.tbl, r.col, v_dflt);
        END IF;
    END LOOP;
END $$;

-- ------------------------------------ document_relationships (polymorphic)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM document_relationships dr
        WHERE NOT EXISTS (
            SELECT 1 FROM migration_archive.migration_id_map m
            WHERE m.tbl = dr.parent_document_type AND m.old_id = dr.parent_document_id)
    ) OR EXISTS (
        SELECT 1 FROM document_relationships dr
        WHERE NOT EXISTS (
            SELECT 1 FROM migration_archive.migration_id_map m
            WHERE m.tbl = dr.child_document_type AND m.old_id = dr.child_document_id)
    ) THEN
        RAISE EXCEPTION 'document_relationships has references without a mapping — fix types/values first';
    END IF;
END $$;

DO $$
DECLARE v_notnull boolean; n bigint;
BEGIN
    -- parent side (through a temp uuid column; see above)
    SELECT (i.is_nullable = 'NO') INTO v_notnull
      FROM information_schema.columns i
     WHERE i.table_schema = 'public' AND i.table_name = 'document_relationships'
       AND i.column_name = 'parent_document_id';
    ALTER TABLE document_relationships ADD COLUMN __new_parent uuid;
    UPDATE document_relationships dr
       SET __new_parent = m.new_id
      FROM migration_archive.migration_id_map m
     WHERE m.tbl = dr.parent_document_type AND m.old_id = dr.parent_document_id;
    SELECT count(*) INTO n FROM document_relationships WHERE __new_parent IS NULL;
    IF n > 0 THEN
        RAISE EXCEPTION 'document_relationships parent map gap: % row(s)', n;
    END IF;
    IF v_notnull THEN
        ALTER TABLE document_relationships ALTER COLUMN __new_parent SET NOT NULL;
    END IF;
    ALTER TABLE document_relationships
        ALTER COLUMN parent_document_id TYPE uuid USING __new_parent;
    ALTER TABLE document_relationships DROP COLUMN __new_parent;

    -- child side
    SELECT (i.is_nullable = 'NO') INTO v_notnull
      FROM information_schema.columns i
     WHERE i.table_schema = 'public' AND i.table_name = 'document_relationships'
       AND i.column_name = 'child_document_id';
    ALTER TABLE document_relationships ADD COLUMN __new_child uuid;
    UPDATE document_relationships dr
       SET __new_child = m.new_id
      FROM migration_archive.migration_id_map m
     WHERE m.tbl = dr.child_document_type AND m.old_id = dr.child_document_id;
    SELECT count(*) INTO n FROM document_relationships WHERE __new_child IS NULL;
    IF n > 0 THEN
        RAISE EXCEPTION 'document_relationships child map gap: % row(s)', n;
    END IF;
    IF v_notnull THEN
        ALTER TABLE document_relationships ALTER COLUMN __new_child SET NOT NULL;
    END IF;
    ALTER TABLE document_relationships
        ALTER COLUMN child_document_id TYPE uuid USING __new_child;
    ALTER TABLE document_relationships DROP COLUMN __new_child;
END $$;

-- ------------------------------------------- polymorphic id columns -> TEXT
ALTER TABLE audit_logs                ALTER COLUMN record_id        TYPE text USING record_id::text;
ALTER TABLE stock_movements           ALTER COLUMN reference_id     TYPE text USING reference_id::text;
ALTER TABLE notification              ALTER COLUMN related_entity_id TYPE text USING related_entity_id::text;
ALTER TABLE scheduled_notifications   ALTER COLUMN related_entity_id TYPE text USING related_entity_id::text;

-- ------------------------------------------- drop stale serial id sequences
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT tbl FROM migration_archive.migration_tables ORDER BY tbl LOOP
        BEGIN
            EXECUTE format('ALTER SEQUENCE public.%I OWNED BY NONE', r.tbl || '_id_seq');
        EXCEPTION WHEN undefined_object THEN NULL;
        END;
        BEGIN
            EXECUTE format('DROP SEQUENCE public.%I CASCADE', r.tbl || '_id_seq');
        EXCEPTION WHEN undefined_object THEN NULL;
        END;
    END LOOP;
END $$;

-- --------------------------------------------------- trigger functions (new)
-- Copied verbatim from scripts/schema.sql so the live triggers get the
-- uuid-typed signatures. Do not edit here by hand — fix schema.sql and
-- regenerate the file.
CREATE OR REPLACE FUNCTION update_timestamp() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at := NOW();
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION audit_changes() RETURNS TRIGGER AS $$
DECLARE old_data JSONB;
new_data JSONB;
BEGIN IF (
    TG_OP = 'UPDATE'
    OR TG_OP = 'DELETE'
) THEN old_data := row_to_json(OLD);
END IF;
IF (
    TG_OP = 'INSERT'
    OR TG_OP = 'UPDATE'
) THEN new_data := row_to_json(NEW);
END IF;
INSERT INTO audit_logs(
        table_name,
        record_id,
        operation,
        old_values,
        new_values,
        changed_by
    )
VALUES (
        TG_TABLE_NAME,
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.id::text
            ELSE NEW.id::text
        END,
        TG_OP,
        old_data,
        new_data,
        CASE
            WHEN TG_OP = 'DELETE' THEN NULL
            WHEN TG_OP = 'INSERT' THEN COALESCE(NEW.updated_by, NEW.created_by)
            ELSE NEW.updated_by
        END
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_quote_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.quote_number IS NULL THEN NEW.quote_number := nextval('sales_quotes_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_invoice_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.invoice_number IS NULL THEN NEW.invoice_number := nextval('sales_invoices_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_delivery_note_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.delivery_note_number IS NULL THEN NEW.delivery_note_number := nextval('sales_delivery_notes_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_return_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.return_number IS NULL THEN NEW.return_number := nextval('sales_returns_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_purchase_order_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.order_number IS NULL THEN NEW.order_number := nextval('purchase_order_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_purchase_delivery_note_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.delivery_note_number IS NULL THEN NEW.delivery_note_number := nextval('purchase_delivery_note_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_purchase_invoice_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.invoice_number IS NULL THEN NEW.invoice_number := nextval('purchase_invoice_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_purchase_return_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.return_number IS NULL THEN NEW.return_number := nextval('purchase_return_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_set_payment_number() RETURNS TRIGGER AS $$ BEGIN
    IF TG_TABLE_NAME = 'customer_payments' THEN
        NEW.payment_number := nextval('customer_payments_number_seq');
    ELSE
        NEW.payment_number := nextval('supplier_payments_number_seq');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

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

CREATE OR REPLACE FUNCTION fn_check_stock_qty() RETURNS trigger AS $$
DECLARE
    v_qty NUMERIC;
    v_product TEXT;
    v_warehouse TEXT;
BEGIN
    SELECT qty INTO v_qty
    FROM stock
    WHERE warehouse_id = NEW.warehouse_id AND product_id = NEW.product_id;

    IF v_qty IS NULL OR v_qty >= 0 THEN
        RETURN NULL;
    END IF;

    SELECT name INTO v_product FROM products WHERE id = NEW.product_id;
    SELECT name INTO v_warehouse FROM warehouses WHERE id = NEW.warehouse_id;

    RAISE EXCEPTION 'Insufficient stock: product "%" would end at % units in warehouse "%". Its goods may already have been sold or moved out.', v_product, v_qty, v_warehouse;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION manage_product_stock_lifecycle() RETURNS TRIGGER AS $$ BEGIN IF (TG_OP = 'INSERT') THEN IF NEW.product_type = 'service' THEN RETURN NEW;
END IF;
INSERT INTO stock (warehouse_id, product_id, qty)
SELECT id,
    NEW.id,
    0
FROM warehouses;
RETURN NEW;
END IF;
return NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_calculate_wac(
        p_product_id UUID,
        p_new_qty NUMERIC,
        p_new_price NUMERIC
    ) RETURNS VOID AS $$
DECLARE v_current_stock NUMERIC;
v_current_price NUMERIC;
v_new_wac NUMERIC;
BEGIN
SELECT COALESCE(SUM(qty), 0) INTO v_current_stock
FROM stock
WHERE product_id = p_product_id;
SELECT buy_price_ht INTO v_current_price
FROM products
WHERE id = p_product_id;
IF v_current_stock + p_new_qty > 0 THEN v_new_wac := (
    (v_current_stock * v_current_price) + (p_new_qty * p_new_price)
) / (v_current_stock + p_new_qty);
UPDATE products
SET buy_price_ht = v_new_wac
WHERE id = p_product_id;
END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_sync_stock_common() RETURNS TRIGGER AS $$
DECLARE v_warehouse_id UUID;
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
        v_item.id::text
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

CREATE OR REPLACE FUNCTION fn_apply_item_movement(
        p_product_id UUID,
        p_warehouse_id UUID,
        p_signed_qty NUMERIC,
        p_source stock_movement_source,
        p_reference_id TEXT,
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
-- Upsert with a delta that can be negative: the ON CONFLICT form cannot be
-- used here because CHECK constraints are evaluated on the pre-arbitration
-- tuple (a negative delta fails stock_qty_check before the conflict branch).
-- Update first, insert only when the row does not exist yet.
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
        p_doc_id UUID,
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
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id::text, r.price);
END LOOP;
ELSIF p_table = 'sales_returns' THEN FOR r IN SELECT sr.warehouse_id,
        sri.product_id,
        sri.qty,
        sri.price,
        sri.id AS item_id
FROM sales_return_items sri
JOIN sales_returns sr ON sr.id = sri.return_id
WHERE sri.return_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id::text, r.price);
END LOOP;
ELSIF p_table = 'purchase_delivery_notes' THEN FOR r IN SELECT pdn.warehouse_id,
        pdni.product_id,
        pdni.qty,
        pdni.price,
        pdni.id AS item_id
FROM purchase_delivery_note_items pdni
JOIN purchase_delivery_notes pdn ON pdn.id = pdni.delivery_note_id
WHERE pdni.delivery_note_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id::text, r.price);
END LOOP;
ELSIF p_table = 'purchase_returns' THEN FOR r IN SELECT pr.warehouse_id,
        pri.product_id,
        pri.qty,
        pri.price,
        pri.id AS item_id
FROM purchase_return_items pri
JOIN purchase_returns pr ON pr.id = pri.return_id
WHERE pri.return_id = p_doc_id LOOP
PERFORM fn_apply_item_movement(r.product_id, r.warehouse_id, r.qty * v_dir, v_src, r.item_id::text, r.price);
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

CREATE OR REPLACE FUNCTION fn_update_sales_invoice_status() RETURNS TRIGGER AS $$
DECLARE v_total_paid NUMERIC;
v_total_ttc NUMERIC;
v_invoice_id UUID;
BEGIN IF (TG_OP = 'DELETE') THEN v_invoice_id := OLD.invoice_id;
ELSE v_invoice_id := NEW.invoice_id;
END IF;
SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
FROM customer_payment_allocations
WHERE invoice_id = v_invoice_id;
SELECT total_ttc INTO v_total_ttc
FROM sales_invoices
WHERE id = v_invoice_id;
UPDATE sales_invoices
SET amount_paid = v_total_paid,
    status = CASE
        WHEN v_total_paid >= v_total_ttc THEN 'paid'::invoice_status
        WHEN v_total_paid > 0 THEN 'partial'::invoice_status
        ELSE 'unpaid'::invoice_status
    END
WHERE id = v_invoice_id;
RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_update_purchase_invoice_status() RETURNS TRIGGER AS $$
DECLARE v_total_paid NUMERIC;
v_total_ttc NUMERIC;
v_invoice_id UUID;
BEGIN IF (TG_OP = 'DELETE') THEN v_invoice_id := OLD.invoice_id;
ELSE v_invoice_id := NEW.invoice_id;
END IF;
SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
FROM supplier_payment_allocations
WHERE invoice_id = v_invoice_id;
SELECT total_ttc INTO v_total_ttc
FROM purchase_invoices
WHERE id = v_invoice_id;
UPDATE purchase_invoices
SET amount_paid = v_total_paid,
    status = CASE
        WHEN v_total_paid >= v_total_ttc THEN 'paid'::purchase_invoice_status
        WHEN v_total_paid > 0 THEN 'partial'::purchase_invoice_status
        ELSE 'unpaid'::purchase_invoice_status
    END
WHERE id = v_invoice_id;
RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_mark_overdue_invoices() RETURNS void AS $$
BEGIN
    UPDATE sales_invoices
    SET status = 'overdue'::invoice_status
    WHERE status IN ('unpaid', 'partial')
        AND due_date IS NOT NULL
        AND due_date < CURRENT_DATE;
    UPDATE purchase_invoices
    SET status = 'overdue'::purchase_invoice_status
    WHERE status IN ('unpaid', 'partial')
        AND due_date IS NOT NULL
        AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- The replaced uuid-bodied functions leave the old integer-arg overloads
-- behind (different signatures survive as separate overloads); drop them.
DROP FUNCTION IF EXISTS fn_calculate_wac(integer, numeric, numeric);
DROP FUNCTION IF EXISTS fn_apply_item_movement(integer, integer, numeric, stock_movement_source, integer, numeric);
DROP FUNCTION IF EXISTS fn_apply_document_items(text, integer, integer, boolean);

-- --------------------------------------------------- payment number triggers
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger
                   WHERE tgname = 'trg_customer_payment_number'
                     AND tgrelid = 'public.customer_payments'::regclass) THEN
        EXECUTE 'CREATE TRIGGER trg_customer_payment_number BEFORE INSERT ON public.customer_payments
                 FOR EACH ROW EXECUTE FUNCTION fn_set_payment_number()';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger
                   WHERE tgname = 'trg_supplier_payment_number'
                     AND tgrelid = 'public.supplier_payments'::regclass) THEN
        EXECUTE 'CREATE TRIGGER trg_supplier_payment_number BEFORE INSERT ON public.supplier_payments
                 FOR EACH ROW EXECUTE FUNCTION fn_set_payment_number()';
    END IF;
END $$;

-- Business triggers back on before views are rebuilt and constraints are
-- re-validated.
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT table_name FROM information_schema.tables
             WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', r.table_name);
    END LOOP;
END $$;

-- Restore the UPDATE OF-column triggers (on now-uuid columns).
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT tgname, tbl, def FROM migration_archive.migration_trigger_defs ORDER BY ord LOOP
        EXECUTE r.def;
    END LOOP;
    IF EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
               WHERE NOT t.tgisinternal AND c.relnamespace = 'public'::regnamespace
                 AND t.tgattr <> ''
                 AND t.tgname NOT IN (SELECT tgname FROM migration_archive.migration_trigger_defs)) THEN
        RAISE EXCEPTION 'an UPDATE OF-column trigger was missed';
    END IF;
END $$;

-- ---------------------------------------------------------- recreate views
DO $$
DECLARE
    r record;
    pending int;
    pass int := 0;
BEGIN
    SELECT count(*) INTO pending FROM migration_archive.migration_view_defs;
    WHILE pending > 0 AND pass <= pending LOOP
        pass := pass + 1;
        FOR r IN SELECT viewname, def FROM migration_archive.migration_view_defs LOOP
            BEGIN
                EXECUTE format('CREATE OR REPLACE VIEW %I AS %s', r.viewname, r.def);
            EXCEPTION WHEN OTHERS THEN
                NULL; -- retry on a later pass (unknown view-on-view order)
            END;
        END LOOP;
        SELECT count(*) INTO pending
        FROM migration_archive.migration_view_defs d
        WHERE NOT EXISTS (SELECT 1 FROM pg_views v
                          WHERE v.schemaname = 'public' AND v.viewname = d.viewname);
    END LOOP;
    IF pending > 0 THEN
        RAISE EXCEPTION 'views failed to recreate: % remaining', pending;
    END IF;
END $$;

-- --------------------------------------------------- recreate FK constraints
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT conname, tbl, def FROM migration_archive.migration_fk_defs ORDER BY ord LOOP
        EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', r.tbl, r.conname, r.def);
    END LOOP;
END $$;

-- ------------------------------------------------------------- verification
DO $$
DECLARE
    r record;
    n bigint;
    n2 bigint;
BEGIN
    -- row counts: nothing lost, only audit_logs may grow
    FOR r IN SELECT tbl, before_count FROM migration_archive.migration_row_counts LOOP
        EXECUTE format('SELECT count(*) FROM public.%I', r.tbl) INTO n;
        UPDATE migration_archive.migration_row_counts SET after_count = n WHERE tbl = r.tbl;
        IF n < r.before_count THEN
            RAISE EXCEPTION 'row count shrank for %: % -> %', r.tbl, r.before_count, n;
        ELSIF n > r.before_count AND r.tbl <> 'audit_logs' THEN
            RAISE EXCEPTION 'row count grew for %: % -> % (only audit_logs may grow)', r.tbl, r.before_count, n;
        END IF;
    END LOOP;

    -- the id map covered every row of every converted (non-empty) table
    FOR r IN SELECT t.tbl, rc.before_count
             FROM migration_archive.migration_tables t
             JOIN migration_archive.migration_row_counts rc ON rc.tbl = t.tbl LOOP
        SELECT count(*) INTO n FROM migration_archive.migration_id_map WHERE tbl = r.tbl;
        IF n <> r.before_count THEN
            RAISE EXCEPTION 'id map incomplete for %: table=% map=%', r.tbl, r.before_count, n;
        END IF;
    END LOOP;

    -- no integer id PK survives
    IF EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_constraint pk ON pk.conrelid = c.oid AND pk.contype = 'p' AND cardinality(pk.conkey) = 1
        CROSS JOIN LATERAL unnest(pk.conkey) k(k)
        JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = k.k
        WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace
          AND a.attname = 'id' AND a.atttypid <> 'uuid'::regtype
    ) THEN
        RAISE EXCEPTION 'an integer id PK survived the migration';
    END IF;

    -- no integer FK column survives
    IF EXISTS (
        SELECT 1
        FROM pg_constraint con
        CROSS JOIN LATERAL unnest(con.conkey) k(k)
        JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.k
        WHERE con.contype = 'f' AND con.connamespace = 'public'::regnamespace
          AND a.atttypid <> 'uuid'::regtype
    ) THEN
        RAISE EXCEPTION 'an integer FK column survived the migration';
    END IF;

    -- FKs fully restored
    EXECUTE 'SELECT count(*) FROM pg_constraint WHERE contype = ''f'' AND connamespace = ''public''::regnamespace' INTO n;
    SELECT count(*) INTO n2 FROM migration_archive.migration_fk_defs;
    IF n <> n2 THEN
        RAISE EXCEPTION 'FK count mismatch: restored % vs captured %', n, n2;
    END IF;

    -- polymorphic columns became text
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public'
                 AND (((table_name = 'audit_logs') AND (column_name = 'record_id'))
                   OR ((table_name = 'stock_movements') AND (column_name = 'reference_id'))
                   OR ((table_name IN ('notification', 'scheduled_notifications')) AND (column_name = 'related_entity_id')))
                 AND data_type <> 'text') THEN
        RAISE EXCEPTION 'polymorphic id columns did not become text';
    END IF;

    -- document_relationships id columns became uuid
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'document_relationships'
                 AND column_name IN ('parent_document_id', 'child_document_id')
                 AND data_type <> 'uuid') THEN
        RAISE EXCEPTION 'document_relationships id columns did not become uuid';
    END IF;

    -- payment_number fully backfilled
    EXECUTE 'SELECT count(*) FROM public.customer_payments WHERE payment_number IS NULL' INTO n;
    EXECUTE 'SELECT count(*) FROM public.supplier_payments WHERE payment_number IS NULL' INTO n2;
    IF n + n2 <> 0 THEN
        RAISE EXCEPTION 'payment_number backfill incomplete: % + % NULL', n, n2;
    END IF;

    -- every converted id keeps its new default
    IF EXISTS (
        SELECT 1 FROM information_schema.columns col
        WHERE col.table_schema = 'public' AND col.column_name = 'id'
          AND EXISTS (SELECT 1 FROM migration_archive.migration_tables m WHERE m.tbl = col.table_name)
          AND (col.column_default IS NULL OR col.column_default NOT LIKE 'gen_random_uuid%')
    ) THEN
        RAISE EXCEPTION 'an id column lost its gen_random_uuid default';
    END IF;

    RAISE NOTICE 'UUID migration complete: % tables, % ids remapped, % FKs restored, % views recreated.',
        (SELECT count(*) FROM migration_archive.migration_row_counts),
        (SELECT count(*) FROM migration_archive.migration_id_map),
        (SELECT count(*) FROM migration_archive.migration_fk_defs),
        (SELECT count(*) FROM migration_archive.migration_view_defs);
END $$;

COMMIT;
