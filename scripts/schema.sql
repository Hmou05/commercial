-- =============================================================================
-- ERP DATABASE SCHEMA (MERGED)
-- Includes: Base Schema + Migration 001 Enhancements
-- =============================================================================
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public AUTHORIZATION postgres;
-- ============================================
-- 1. ENUM TYPES
-- ============================================
-- Document statuses
CREATE TYPE partner_type AS ENUM ('person', 'enterprise', 'association');
CREATE TYPE pricing_method AS ENUM ('fixed', 'percentage');
CREATE TYPE sales_quote_status AS ENUM ('draft', 'accepted', 'rejected');
CREATE TYPE delivery_note_status AS ENUM ('draft', 'validated');
CREATE TYPE invoice_status AS ENUM ('draft', 'paid', 'unpaid', 'partial');
CREATE TYPE purchase_order_status AS ENUM ('draft', 'ordered', 'received');
CREATE TYPE purchase_delivery_status AS ENUM ('received', 'pending');
CREATE TYPE purchase_invoice_status AS ENUM ('unpaid', 'paid', 'partial');
-- Stock movement types
CREATE TYPE stock_movement_type AS ENUM ('in', 'out');
CREATE TYPE stock_movement_source AS ENUM ('sale', 'purchase', 'manual');
-- Payment method
CREATE TYPE payment_method AS ENUM ('cash', 'card', 'bank', 'cheque');
-- ============================================
-- 2. SEQUENCES (For Document Numbering)
-- ============================================
CREATE SEQUENCE quote_number_seq START 1;
CREATE SEQUENCE sales_delivery_note_number_seq START 1;
CREATE SEQUENCE sales_invoice_number_seq START 1;
CREATE SEQUENCE sales_return_number_seq START 1;
CREATE SEQUENCE purchase_order_number_seq START 1;
CREATE SEQUENCE purchase_delivery_note_number_seq START 1;
CREATE SEQUENCE purchase_invoice_number_seq START 1;
CREATE SEQUENCE purchase_return_number_seq START 1;
-- ============================================
-- 2. EXTENSIONS
-- ============================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- ============================================
-- 3. appuser
-- ============================================
CREATE TABLE IF NOT EXISTS appuser (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(20) NOT NULL,
    last_name VARCHAR(20) NOT NULL,
    username VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role VARCHAR(10) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- ============================================
-- 4. MAIN ENTITIES (Customers, Suppliers, Workers)
-- ============================================
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    type partner_type,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    type partner_type,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    -- Audit & Meta
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    role VARCHAR(50),
    salary DECIMAL(10, 2) NOT NULL,
    -- Audit & Meta
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- ============================================
-- 5. INVENTORY & STOCK
-- ============================================
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS tax (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    rate DECIMAL(5, 2) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES categories(id) ON DELETE
    SET NULL,
        name VARCHAR(200) NOT NULL,
        buy_price_ht NUMERIC(20, 2) NOT NULL,
        tax_id UUID REFERENCES tax(id) ON DELETE
    SET NULL,
        buy_price_ttc NUMERIC(20, 2) NOT NULL,
        pricing pricing_method NOT NULL,
        percentage NUMERIC(5, 2) DEFAULT -1,
        sell_price NUMERIC(20, 2) NOT NULL,
        -- If the pricing method is fixed, this is the sell price and percentage will be -1, if the pricing method is percentage, this is the 100% + percentage % times the buy price ttc
        stock_alert NUMERIC(20, 2) DEFAULT 0,
        -- Audit & Meta
        created_by UUID REFERENCES appuser(id),
        updated_by UUID REFERENCES appuser(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS warehouses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    location VARCHAR(200),
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS stock (
    warehouse_id UUID REFERENCES warehouses(id),
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0 CHECK (qty >= 0),
    PRIMARY KEY (warehouse_id, product_id)
);
CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouses(id),
    product_id UUID REFERENCES products(id),
    qty NUMERIC(12, 3) NOT NULL,
    type stock_movement_type NOT NULL,
    source stock_movement_source NOT NULL,
    reference_id UUID,
    created_at TIMESTAMP DEFAULT NOW()
);
-- ============================================
-- 6. SALES DOCUMENTS
-- ============================================
-- Quotes
CREATE TABLE IF NOT EXISTS quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id),
    quote_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    tva UUID REFERENCES tax(id),
    total_ttc NUMERIC NOT NULL,
    status sales_quote_status NOT NULL DEFAULT 'draft',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS quote_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID REFERENCES quotes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0,
    price NUMERIC(20, 2) NOT NULL DEFAULT 0,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Delivery Notes
CREATE TABLE IF NOT EXISTS sales_delivery_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id),
    warehouse_id UUID REFERENCES warehouses(id),
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC NOT NULL,
    tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    notes TEXT,
    status delivery_note_status NOT NULL DEFAULT 'draft',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sales_delivery_note_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_note_id UUID REFERENCES sales_delivery_notes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);
-- Invoices
CREATE TABLE IF NOT EXISTS sales_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouses(id),
    customer_id UUID REFERENCES customers(id),
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status invoice_status NOT NULL DEFAULT 'unpaid',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sales_invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES sales_invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Sales Returns
CREATE TABLE IF NOT EXISTS sales_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number INTEGER,
    return_date TIMESTAMP DEFAULT NOW(),
    customer_id UUID REFERENCES customers(id),
    warehouse_id UUID REFERENCES warehouses(id),
    reason TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sales_return_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_id UUID REFERENCES sales_returns(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- ============================================
-- 7. PURCHASE DOCUMENTS
-- ============================================
-- Purchase Orders
CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id),
    order_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    status sales_quote_status NOT NULL DEFAULT 'draft',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Supplier Delivery Notes
CREATE TABLE IF NOT EXISTS purchase_delivery_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id),
    warehouse_id UUID REFERENCES warehouses(id),
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    notes TEXT,
    status purchase_delivery_status NOT NULL DEFAULT 'pending',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS purchase_delivery_note_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_note_id UUID REFERENCES purchase_delivery_notes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);
-- Supplier Invoices
CREATE TABLE IF NOT EXISTS purchase_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouses(id),
    supplier_id UUID REFERENCES suppliers(id),
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status purchase_invoice_status NOT NULL DEFAULT 'unpaid',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS purchase_invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES purchase_invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Purchase Returns
CREATE TABLE IF NOT EXISTS purchase_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number INTEGER,
    return_date TIMESTAMP DEFAULT NOW(),
    supplier_id UUID REFERENCES suppliers(id),
    warehouse_id UUID REFERENCES warehouses(id),
    reason TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS purchase_return_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_id UUID REFERENCES purchase_returns(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- ============================================
-- 8. PAYMENTS
-- ============================================
CREATE TABLE IF NOT EXISTS customer_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES sales_invoices(id),
    amount NUMERIC NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS supplier_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES purchase_invoices(id),
    amount NUMERIC NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- ============================================
-- 9. AUDIT LOGS
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    table_name TEXT,
    record_id UUID,
    operation TEXT,
    old_values JSONB,
    new_values JSONB,
    changed_by UUID REFERENCES appuser(id),
    ip_address VARCHAR(45),
    changed_at TIMESTAMP DEFAULT NOW()
);
-- ============================================
-- 10. INDEXES
-- ============================================
-- Basic Indexes
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_tax ON products(tax_id);
CREATE INDEX idx_stock_product ON stock(product_id);
CREATE INDEX idx_sales_invoices_customer ON sales_invoices(customer_id);
CREATE INDEX idx_purchase_invoices_supplier ON purchase_invoices(supplier_id);
-- Document Number Indexes
CREATE INDEX idx_quotes_number ON quotes(quote_number);
CREATE INDEX idx_sales_delivery_notes_number ON sales_delivery_notes(delivery_note_number);
CREATE INDEX idx_sales_invoices_number ON sales_invoices(invoice_number);
CREATE INDEX idx_purchase_orders_number ON purchase_orders(order_number);
CREATE INDEX idx_purchase_delivery_notes_number ON purchase_delivery_notes(delivery_note_number);
CREATE INDEX idx_purchase_invoices_number ON purchase_invoices(invoice_number);
-- Status & Date Indexes
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_sales_invoices_due_date ON sales_invoices(due_date);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_warehouse ON stock_movements(warehouse_id);
-- Payment Indexes
CREATE INDEX idx_customer_payments_invoice ON customer_payments(invoice_id);
CREATE INDEX idx_supplier_payments_invoice ON supplier_payments(invoice_id);
-- ============================================
-- 11. VIEWS
-- ============================================
-- ============================================
-- 12. FUNCTIONS: GENERAL UTILITIES
-- ============================================
-- 12.1 Soft Delete Function
-- 12.2 Update Timestamp Function
CREATE OR REPLACE FUNCTION update_timestamp() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at := NOW();
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- 12.3 Audit Function (Enhanced with JSON logging)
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
            WHEN TG_OP = 'DELETE' THEN OLD.id
            ELSE NEW.id
        END,
        TG_OP,
        old_data,
        new_data,
        CASE
            WHEN TG_OP = 'DELETE' THEN NULL
            ELSE NEW.updated_by
        END -- Assumes updated_by tracks the user
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- ============================================
-- 13. FUNCTIONS: AUTO-NUMBERING
-- ============================================
CREATE OR REPLACE FUNCTION set_quote_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.quote_number IS NULL THEN NEW.quote_number := nextval('quote_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION set_sales_delivery_note_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.delivery_note_number IS NULL THEN NEW.delivery_note_number := nextval('sales_delivery_note_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION set_sales_invoice_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.invoice_number IS NULL THEN NEW.invoice_number := nextval('sales_invoice_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION set_purchase_order_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.order_number IS NULL THEN NEW.order_number := nextval('purchase_order_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION set_purchase_delivery_note_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.delivery_note_number IS NULL THEN NEW.delivery_note_number := nextval('purchase_delivery_note_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION set_purchase_invoice_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.invoice_number IS NULL THEN NEW.invoice_number := nextval('purchase_invoice_number_seq');
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Old stock functions removed in favor of fn_sync_stock_common
-- ============================================
-- 15. APPLY TRIGGERS
-- ============================================
-- 1. Create the Trigger Function
CREATE OR REPLACE FUNCTION manage_product_stock_lifecycle() RETURNS TRIGGER AS $$ BEGIN -- Scenario 1: A new product is created
    IF (TG_OP = 'INSERT') THEN -- Insert a stock record (qty 0) for EVERY existing warehouse
INSERT INTO stock (warehouse_id, product_id, qty)
SELECT id,
    NEW.id,
    0
FROM warehouses;
RETURN NEW;
-- Scenario 2: A product is deleted
ELSIF (TG_OP = 'DELETE') THEN -- Manually remove stock records to maintain referential integrity
DELETE FROM stock
WHERE product_id = OLD.id;
RETURN OLD;
END IF;
RETURN NULL;
END;
$$ LANGUAGE plpgsql;
-- 2. Attach the Trigger to the 'products' table
DROP TRIGGER IF EXISTS trg_init_cleanup_stock ON products;
CREATE TRIGGER trg_init_cleanup_stock
AFTER
INSERT
    OR DELETE ON products FOR EACH ROW EXECUTE FUNCTION manage_product_stock_lifecycle();
-- 15.1 Auto-Numbering Triggers
CREATE TRIGGER trg_set_quote_number BEFORE
INSERT ON quotes FOR EACH ROW EXECUTE FUNCTION set_quote_number();
CREATE TRIGGER trg_set_sales_dn_number BEFORE
INSERT ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION set_sales_delivery_note_number();
CREATE TRIGGER trg_set_sales_inv_number BEFORE
INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION set_sales_invoice_number();
CREATE TRIGGER trg_set_purch_ord_number BEFORE
INSERT ON purchase_orders FOR EACH ROW EXECUTE FUNCTION set_purchase_order_number();
CREATE TRIGGER trg_set_purch_dn_number BEFORE
INSERT ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION set_purchase_delivery_note_number();
CREATE TRIGGER trg_set_purch_inv_number BEFORE
INSERT ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION set_purchase_invoice_number();
-- 15.4 Audit Triggers
CREATE TRIGGER trg_customers_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON customers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_suppliers_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON suppliers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_workers_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON workers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_quotes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON quotes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_sales_dn_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_sales_inv_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purch_ord_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_orders FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purch_dn_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purch_inv_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_payments_cust_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON customer_payments FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_payments_supp_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON supplier_payments FOR EACH ROW EXECUTE FUNCTION audit_changes();
-- Unified stock triggers will be applied below
-- ============================================
-- 11. DOCUMENT RELATIONSHIPS
-- ============================================
CREATE TABLE IF NOT EXISTS document_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_document_type VARCHAR(50) NOT NULL,
    -- quotes, sales_delivery_notes, purchase_orders, etc
    parent_document_id UUID NOT NULL,
    child_document_type VARCHAR(50) NOT NULL,
    child_document_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS notification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    notification_type VARCHAR(50),
    related_entity_type VARCHAR(50),
    related_entity_id UUID,
    priority VARCHAR(20) DEFAULT 'LOW',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS notification_preference (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL,
    in_app_enabled BOOLEAN DEFAULT TRUE,
    desktop_enabled BOOLEAN DEFAULT FALSE,
    sound_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, notification_type)
);
CREATE TABLE IF NOT EXISTS settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, category)
);
-- ============================================
-- 12. INDEXES (Continued)
-- ============================================
CREATE INDEX idx_doc_rel_parent ON document_relationships(parent_document_id);
CREATE INDEX idx_doc_rel_child ON document_relationships(child_document_id);
-- ============================================
-- 13. DATA SEEDING
-- ============================================
INSERT INTO appuser (
        first_name,
        last_name,
        username,
        email,
        password,
        role
    )
VALUES (
        'Mohamed',
        'HAMMOU',
        'admin',
        'hammou@email.com',
        'admin123',
        'ADMIN'
    );
INSERT INTO customers (name, type, ice, phone, email, address)
VALUES (
        'Customer 1',
        'enterprise',
        '45678298378838',
        '123456789',
        'customer1@email.com',
        'Address 1'
    );
INSERT INTO suppliers (name, type, ice, phone, email, address)
VALUES (
        'Supplier 1',
        'enterprise',
        '45658268379831',
        '123456749',
        'supplier1@email.com',
        'Address 1,234'
    );
INSERT INTO categories (name)
VALUES ('PVC'),
    ('PE'),
    ('ACIER'),
    ('LAITON'),
    ('POLY');
INSERT INTO tax (name, rate)
VALUES ('EXO', 0),
    ('TVA 20%', 20) ON CONFLICT DO NOTHING;
INSERT INTO warehouses (name, location, created_by)
VALUES (
        'Main Warehouse',
        '123 Main St, Cityville',
        (
            SELECT id
            FROM appuser
            WHERE username = 'admin'
        )
    );
INSERT INTO products (
        name,
        category_id,
        tax_id,
        buy_price_ht,
        buy_price_ttc,
        pricing,
        percentage,
        sell_price,
        stock_alert,
        created_by
    )
VALUES (
        'Product 1',
        (
            SELECT id
            FROM categories
            WHERE name = 'PVC'
        ),
        (
            SELECT id
            FROM tax
            WHERE name = 'TVA 20%'
        ),
        100,
        120,
        'percentage',
        20,
        144,
        10,
        (
            SELECT id
            FROM appuser
            WHERE username = 'admin'
        )
    );
-- =============================================================================
-- MIGRATION 002: DATABASE LOGIC ENHANCEMENT
-- Description: Moves Payment Status, Stock Returns, and Pricing Logic to DB
-- =============================================================================
-- ============================================
-- 1. INVOICE STATUS AUTOMATION
-- ============================================
-- Function to calculate and update invoice status
CREATE OR REPLACE FUNCTION update_invoice_payment_status() RETURNS TRIGGER AS $$
DECLARE v_invoice_id UUID;
v_total_paid NUMERIC(12, 2);
v_invoice_total NUMERIC(12, 2);
v_table_name TEXT;
BEGIN -- Determine which table we are dealing with based on the trigger table
IF TG_TABLE_NAME = 'customer_payments' THEN v_table_name := 'sales_invoices';
v_invoice_id := COALESCE(NEW.invoice_id, OLD.invoice_id);
ELSIF TG_TABLE_NAME = 'supplier_payments' THEN v_table_name := 'purchase_invoices';
v_invoice_id := COALESCE(NEW.invoice_id, OLD.invoice_id);
ELSE RETURN NULL;
END IF;
-- Calculate total paid for this invoice
-- We can't use dynamic SQL easily for selecting from different tables with different names in PL/pgSQL unless strict conventions
-- So we branch
IF v_table_name = 'sales_invoices' THEN
SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
FROM customer_payments
WHERE invoice_id = v_invoice_id;
SELECT total_ttc INTO v_invoice_total
FROM sales_invoices
WHERE id = v_invoice_id;
-- Update invoice
UPDATE sales_invoices
SET amount_paid = v_total_paid,
    status = CASE
        WHEN v_total_paid >= v_invoice_total THEN 'paid'::invoice_status
        WHEN v_total_paid > 0 THEN 'partial'::invoice_status
        ELSE 'unpaid'::invoice_status
    END,
    updated_at = NOW()
WHERE id = v_invoice_id;
ELSIF v_table_name = 'purchase_invoices' THEN
SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
FROM supplier_payments
WHERE invoice_id = v_invoice_id;
SELECT total_ttc INTO v_invoice_total
FROM purchase_invoices
WHERE id = v_invoice_id;
-- Update invoice
UPDATE purchase_invoices
SET amount_paid = v_total_paid,
    status = CASE
        WHEN v_total_paid >= v_invoice_total THEN 'paid'::purchase_invoice_status
        WHEN v_total_paid > 0 THEN 'partial'::purchase_invoice_status
        ELSE 'unpaid'::purchase_invoice_status
    END,
    updated_at = NOW()
WHERE id = v_invoice_id;
END IF;
RETURN NULL;
-- After trigger, return value ignored
END;
$$ LANGUAGE plpgsql;
-- Apply Triggers
DROP TRIGGER IF EXISTS trg_customer_payment_status ON customer_payments;
CREATE TRIGGER trg_customer_payment_status
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON customer_payments FOR EACH ROW EXECUTE FUNCTION update_invoice_payment_status();
DROP TRIGGER IF EXISTS trg_supplier_payment_status ON supplier_payments;
CREATE TRIGGER trg_supplier_payment_status
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON supplier_payments FOR EACH ROW EXECUTE FUNCTION update_invoice_payment_status();
-- Old return stock functions removed
-- ============================================
-- 3. PRICING RULES ENFORCEMENT
-- ============================================
CREATE OR REPLACE FUNCTION maintain_pricing_consistency() RETURNS TRIGGER AS $$ BEGIN IF NEW.pricing = 'fixed' THEN -- If fixed price, calculate the percentage margin
    -- Formula: Margin % = ((Sell - Buy) / Buy) * 100
    IF NEW.buy_price_ttc > 0 THEN NEW.percentage := ROUND(
        (
            (
                (NEW.sell_price - NEW.buy_price_ttc) / NEW.buy_price_ttc
            ) * 100
        ),
        2
    );
ELSE NEW.percentage := 0;
END IF;
ELSIF NEW.pricing = 'percentage' THEN -- If percentage pricing, calculate the sell price
-- Formula: Sell = Buy * (1 + (Percentage / 100))
NEW.sell_price := ROUND(
    (NEW.buy_price_ttc * (1 + (NEW.percentage / 100))),
    2
);
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Apply Trigger
DROP TRIGGER IF EXISTS trg_pricing_consistency ON products;
CREATE TRIGGER trg_pricing_consistency BEFORE
INSERT
    OR
UPDATE ON products FOR EACH ROW EXECUTE FUNCTION maintain_pricing_consistency();
-- ============================================
-- UNIFIED STOCK MANAGEMENT (v2)
-- ============================================
CREATE OR REPLACE FUNCTION fn_sync_stock_common() RETURNS TRIGGER AS $$
DECLARE v_warehouse_id UUID;
v_factor INTEGER;
v_item RECORD;
v_is_direct BOOLEAN := TRUE;
v_status TEXT;
BEGIN v_item := COALESCE(NEW, OLD);
-- 1. Determine Factor, Warehouse ID, and Status based on table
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
    'validated' INTO v_warehouse_id,
    v_status
FROM sales_returns
WHERE id = v_item.return_id;
v_factor := 1;
WHEN 'purchase_return_items' THEN
SELECT warehouse_id,
    'received' INTO v_warehouse_id,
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
-- Invoices are considered active for stock immediately if direct
v_status := 'validated';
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
v_status := 'received';
ELSE RETURN v_item;
END CASE
;
-- 2. Skip if not direct, no warehouse, or NOT in active status (draft/pending)
-- Active statuses: 'validated' for sales, 'received' for purchases/returns
IF NOT v_is_direct
OR v_warehouse_id IS NULL
OR (
    v_status != 'validated'
    AND v_status != 'received'
) THEN RETURN v_item;
END IF;
-- 3. Apply Stock Change
-- Formula: stock = stock - (old * factor) + (new * factor)
IF (TG_OP = 'INSERT') THEN -- Check if stock exists and would become negative
IF EXISTS (
    SELECT 1
    FROM stock
    WHERE product_id = NEW.product_id
        AND warehouse_id = v_warehouse_id
        AND (qty + (NEW.qty * v_factor)) < 0
) THEN RAISE EXCEPTION 'Insufficient stock for product ID %. Resulting quantity cannot be negative.',
NEW.product_id;
END IF;
-- If it's a sale (factor -1) and record doesn't exist yet, it's also insufficient stock
IF (NEW.qty * v_factor) < 0
AND NOT EXISTS (
    SELECT 1
    FROM stock
    WHERE product_id = NEW.product_id
        AND warehouse_id = v_warehouse_id
) THEN RAISE EXCEPTION 'Insufficient stock. Product ID % not found in warehouse.',
NEW.product_id;
END IF;
-- Apply WAC if it's a purchase movement
IF v_factor = 1 THEN PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price);
END IF;
IF (NEW.qty * v_factor) >= 0 THEN
INSERT INTO stock (product_id, warehouse_id, qty)
VALUES (
        NEW.product_id,
        v_warehouse_id,
        NEW.qty * v_factor
    ) ON CONFLICT (product_id, warehouse_id) DO
UPDATE
SET qty = stock.qty + (NEW.qty * v_factor);
ELSE -- For sales (negative change), we already verified row exists and qty is sufficient
UPDATE stock
SET qty = qty + (NEW.qty * v_factor)
WHERE product_id = NEW.product_id
    AND warehouse_id = v_warehouse_id;
END IF;
ELSIF (TG_OP = 'UPDATE') THEN -- Check for negative stock before update
IF EXISTS (
    SELECT 1
    FROM stock
    WHERE product_id = NEW.product_id
        AND warehouse_id = v_warehouse_id
        AND (
            qty - (OLD.qty * v_factor) + (NEW.qty * v_factor)
        ) < 0
) THEN RAISE EXCEPTION 'Insufficient stock for product ID %. Resulting quantity cannot be negative.',
NEW.product_id;
END IF;
-- Apply WAC if pricing or qty changed in a purchase movement
IF v_factor = 1
AND (
    OLD.qty != NEW.qty
    OR OLD.price != NEW.price
) THEN -- Recalculate WAC by first reverting old qty, then applying new qty
-- NOTE: In a more complex system, we might need a full recalculation from history, 
-- but for this trigger we follow the formula: (current_stock * current_price + new_qty * new_price) / (current_stock + new_qty)
-- Since current_stock already includes OLD.qty (because this is an AFTER trigger? No, fn_sync_stock_common is called from trigger)
-- Actually, the stock hasn't been updated yet in THIS function. 
-- BUT if it's an AFTER trigger, the data is in the DB? 
-- In PostgreSQL, AFTER triggers see the changes in the table but the transaction hasn't committed.
-- However, fn_sync_stock_common is the one updating the 'stock' table.
-- So 'stock' table doesn't have the new qty yet.
PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price);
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
-- ============================================
-- 3.1 WEIGHTED AVERAGE COST (WAC) CALCULATION
-- ============================================
CREATE OR REPLACE FUNCTION fn_calculate_wac(
        p_product_id UUID,
        p_new_qty NUMERIC,
        p_new_price NUMERIC
    ) RETURNS VOID AS $$
DECLARE v_current_stock NUMERIC;
v_current_price NUMERIC;
v_new_wac NUMERIC;
BEGIN -- 1. Get total current stock across all warehouses
SELECT COALESCE(SUM(qty), 0) INTO v_current_stock
FROM stock
WHERE product_id = p_product_id;
-- 2. Get current buy price HT
SELECT buy_price_ht INTO v_current_price
FROM products
WHERE id = p_product_id;
-- 3. Calculate new WAC
-- Formula: (current_stock * current_price + new_qty * new_price) / (current_stock + new_qty)
IF (v_current_stock + p_new_qty) > 0 THEN v_new_wac := (
    (v_current_stock * v_current_price) + (p_new_qty * p_new_price)
) / (v_current_stock + p_new_qty);
-- 4. Update product prices
-- Existing trigger trg_pricing_consistency will handle sell_price automatically
UPDATE products
SET buy_price_ht = v_new_wac,
    buy_price_ttc = v_new_wac * (
        1 + (
            SELECT rate
            FROM tax
            WHERE id = products.tax_id
        ) / 100
    ),
    updated_at = NOW()
WHERE id = p_product_id;
END IF;
END;
$$ LANGUAGE plpgsql;
-- 4. Function to handle status transitions (Draft -> Validated / Pending -> Received)
CREATE OR REPLACE FUNCTION fn_on_document_status_change() RETURNS TRIGGER AS $$
DECLARE v_factor INTEGER;
v_item RECORD;
v_is_sales BOOLEAN;
v_active_status TEXT;
v_draft_status TEXT;
BEGIN IF TG_TABLE_NAME = 'sales_delivery_notes' THEN v_factor := -1;
v_active_status := 'validated';
v_draft_status := 'draft';
v_is_sales := TRUE;
ELSIF TG_TABLE_NAME = 'purchase_delivery_notes' THEN v_factor := 1;
v_active_status := 'received';
v_draft_status := 'pending';
v_is_sales := FALSE;
ELSE RETURN NEW;
END IF;
-- Transition: Draft -> Active (Apply Stock)
IF (
    OLD.status::text = v_draft_status
    AND NEW.status::text = v_active_status
) THEN IF v_is_sales THEN FOR v_item IN
SELECT *
FROM sales_delivery_note_items
WHERE delivery_note_id = NEW.id LOOP -- Check negative stock for sales
    IF EXISTS (
        SELECT 1
        FROM stock
        WHERE product_id = v_item.product_id
            AND warehouse_id = NEW.warehouse_id
            AND (qty + (v_item.qty * v_factor)) < 0
    ) THEN RAISE EXCEPTION 'Insufficient stock for product % during validation.',
    v_item.product_id;
END IF;
UPDATE stock
SET qty = qty + (v_item.qty * v_factor)
WHERE product_id = v_item.product_id
    AND warehouse_id = NEW.warehouse_id;
END LOOP;
ELSE FOR v_item IN
SELECT *
FROM purchase_delivery_note_items
WHERE delivery_note_id = NEW.id LOOP -- Apply WAC Pricing before stock update
    PERFORM fn_calculate_wac(v_item.product_id, v_item.qty, v_item.price);
UPDATE stock
SET qty = qty + (v_item.qty * v_factor)
WHERE product_id = v_item.product_id
    AND warehouse_id = NEW.warehouse_id;
END LOOP;
END IF;
-- Transition: Active -> Draft (Revert Stock)
ELSIF (
    OLD.status::text = v_active_status
    AND NEW.status::text = v_draft_status
) THEN IF v_is_sales THEN FOR v_item IN
SELECT *
FROM sales_delivery_note_items
WHERE delivery_note_id = NEW.id LOOP
UPDATE stock
SET qty = qty - (v_item.qty * v_factor)
WHERE product_id = v_item.product_id
    AND warehouse_id = NEW.warehouse_id;
END LOOP;
ELSE FOR v_item IN
SELECT *
FROM purchase_delivery_note_items
WHERE delivery_note_id = NEW.id LOOP -- Check if reverting purchase (decreasing stock) causes negative stock
    IF EXISTS (
        SELECT 1
        FROM stock
        WHERE product_id = v_item.product_id
            AND warehouse_id = NEW.warehouse_id
            AND (qty - (v_item.qty * v_factor)) < 0
    ) THEN RAISE EXCEPTION 'Cannot revert to pending: stock for product % would become negative.',
    v_item.product_id;
END IF;
UPDATE stock
SET qty = qty - (v_item.qty * v_factor)
WHERE product_id = v_item.product_id
    AND warehouse_id = NEW.warehouse_id;
END LOOP;
END IF;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- 5. Function to handle document deletion (Revert stock if active)
CREATE OR REPLACE FUNCTION fn_on_document_delete() RETURNS TRIGGER AS $$
DECLARE v_factor INTEGER;
v_item RECORD;
v_active_status TEXT;
BEGIN IF TG_TABLE_NAME = 'sales_delivery_notes' THEN v_factor := -1;
v_active_status := 'validated';
ELSIF TG_TABLE_NAME = 'purchase_delivery_notes' THEN v_factor := 1;
v_active_status := 'received';
ELSE RETURN OLD;
END IF;
IF (OLD.status::text = v_active_status) THEN IF TG_TABLE_NAME = 'sales_delivery_notes' THEN FOR v_item IN
SELECT *
FROM sales_delivery_note_items
WHERE delivery_note_id = OLD.id LOOP
UPDATE stock
SET qty = qty - (v_item.qty * v_factor)
WHERE product_id = v_item.product_id
    AND warehouse_id = OLD.warehouse_id;
END LOOP;
ELSE FOR v_item IN
SELECT *
FROM purchase_delivery_note_items
WHERE delivery_note_id = OLD.id LOOP -- Check if deleting purchase (decreasing stock) causes negative stock
    IF EXISTS (
        SELECT 1
        FROM stock
        WHERE product_id = v_item.product_id
            AND warehouse_id = OLD.warehouse_id
            AND (qty - (v_item.qty * v_factor)) < 0
    ) THEN RAISE EXCEPTION 'Cannot delete received document: stock for product % would become negative.',
    v_item.product_id;
END IF;
UPDATE stock
SET qty = qty - (v_item.qty * v_factor)
WHERE product_id = v_item.product_id
    AND warehouse_id = OLD.warehouse_id;
END LOOP;
END IF;
END IF;
RETURN OLD;
END;
$$ LANGUAGE plpgsql;
-- 6. Apply Status Transition Triggers
DROP TRIGGER IF EXISTS trg_sales_dn_status_change ON sales_delivery_notes;
CREATE TRIGGER trg_sales_dn_status_change BEFORE
UPDATE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_on_document_status_change();
DROP TRIGGER IF EXISTS trg_purchase_dn_status_change ON purchase_delivery_notes;
CREATE TRIGGER trg_purchase_dn_status_change BEFORE
UPDATE ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_on_document_status_change();
-- 7. Apply Document Deletion Triggers
DROP TRIGGER IF EXISTS trg_sales_dn_delete ON sales_delivery_notes;
CREATE TRIGGER trg_sales_dn_delete BEFORE DELETE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_on_document_delete();
DROP TRIGGER IF EXISTS trg_purchase_dn_delete ON purchase_delivery_notes;
CREATE TRIGGER trg_purchase_dn_delete BEFORE DELETE ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_on_document_delete();
-- Apply Unified Triggers
-- Sales
DROP TRIGGER IF EXISTS trg_sales_dn_stock ON sales_delivery_note_items;
CREATE TRIGGER trg_sales_dn_stock
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_delivery_note_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
DROP TRIGGER IF EXISTS trg_sales_invoice_stock ON sales_invoice_items;
CREATE TRIGGER trg_sales_invoice_stock
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_invoice_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
DROP TRIGGER IF EXISTS trg_sales_return_stock ON sales_return_items;
CREATE TRIGGER trg_sales_return_stock
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_return_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
-- Purchase
DROP TRIGGER IF EXISTS trg_purchase_dn_stock ON purchase_delivery_note_items;
CREATE TRIGGER trg_purchase_dn_stock
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_delivery_note_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
DROP TRIGGER IF EXISTS trg_purchase_invoice_stock ON purchase_invoice_items;
CREATE TRIGGER trg_purchase_invoice_stock
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_invoice_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
DROP TRIGGER IF EXISTS trg_purchase_return_stock ON purchase_return_items;
CREATE TRIGGER trg_purchase_return_stock
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_return_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
-- End of Schema