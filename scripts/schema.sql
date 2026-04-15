<<<<<<< HEAD
-- =============================================================================
-- ERP DATABASE SCHEMA (MERGED & CONSOLIDATED)
-- Includes:
-- - Base Schema (Auth, Partners, Products, Documents)
-- - Stock Logic (Warehouses, Movements, Triggers)
-- - Document Numbering (Sequences)
-- - Partner Versioning (Snapshotting partner details on documents)
-- - Audit Logging
-- - Cascading Deletes for cleanup
-- =============================================================================
DROP SCHEMA public CASCADE;
CREATE SCHEMA public AUTHORIZATION postgres;
-- ============================================
-- 1. ENUM TYPES
-- ============================================
CREATE TYPE partner_type AS ENUM ('person', 'enterprise', 'association');
CREATE TYPE pricing_method AS ENUM ('fixed', 'percentage');
CREATE TYPE sales_quote_status AS ENUM ('draft', 'accepted', 'rejected');
CREATE TYPE delivery_note_status AS ENUM ('draft', 'validated');
CREATE TYPE invoice_status AS ENUM ('draft', 'paid', 'unpaid', 'partial', 'overdue');
CREATE TYPE purchase_order_status AS ENUM ('draft', 'ordered', 'received');
CREATE TYPE purchase_delivery_status AS ENUM ('received', 'pending');
CREATE TYPE purchase_invoice_status AS ENUM ('draft', 'unpaid', 'paid', 'partial');
CREATE TYPE stock_movement_type AS ENUM ('in', 'out');
CREATE TYPE stock_movement_source AS ENUM ('sale', 'purchase', 'manual');
CREATE TYPE payment_method AS ENUM ('cash', 'card', 'bank', 'cheque');
-- Added 'box' type
CREATE TYPE product_type AS ENUM ('simple', 'composed', 'service');
-- ============================================
-- 2. EXTENSIONS
-- ============================================
-- ============================================
-- 3. SEQUENCES (Starting at 1000)
-- ============================================
CREATE SEQUENCE IF NOT EXISTS sales_quotes_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_invoices_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_delivery_notes_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_returns_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_order_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_delivery_note_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_invoice_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_return_number_seq START 1000;
-- ============================================
-- 4. TABLES
-- ============================================
-- Auth & Users
CREATE TABLE appuser (
    id SERIAL PRIMARY KEY,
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
-- Core Entities
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    type partner_type,
    balance NUMERIC(20, 2) DEFAULT 0,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    type partner_type,
    balance NUMERIC(20, 2) DEFAULT 0,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Inventory & Products
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE tax (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    rate DECIMAL(5, 2) NOT NULL UNIQUE,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    category_id INTEGER REFERENCES categories(id) ON DELETE
    SET NULL,
        name VARCHAR(200) NOT NULL,
        image_url TEXT,
        image_data BYTEA,
        product_type product_type NOT NULL DEFAULT 'simple',
        buy_price_ht NUMERIC(20, 2) NOT NULL,
        tax_id INTEGER REFERENCES tax(id) ON DELETE
    SET NULL,
        buy_price_ttc NUMERIC(20, 2) NOT NULL,
        pricing pricing_method NOT NULL,
        percentage NUMERIC(5, 2) DEFAULT -1,
        sell_price NUMERIC(20, 2) NOT NULL,
        stock_alert NUMERIC(20, 2) DEFAULT 0,
        installation_cost NUMERIC(20, 2) DEFAULT 0,
        created_by INTEGER REFERENCES appuser(id),
        updated_by INTEGER REFERENCES appuser(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE product_components (
    id SERIAL PRIMARY KEY,
    kit_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    component_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity NUMERIC(20, 3) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(kit_product_id, component_product_id)
);
CREATE TABLE warehouses (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(200),
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Stock tables with CASCADE (from fix_deletion.sql)
CREATE TABLE stock (
    warehouse_id INTEGER REFERENCES warehouses(id),
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0,
    PRIMARY KEY (warehouse_id, product_id)
);
CREATE TABLE stock_movements (
    id SERIAL PRIMARY KEY,
    warehouse_id INTEGER REFERENCES warehouses(id),
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    qty NUMERIC(12, 3) NOT NULL,
    type stock_movement_type NOT NULL,
    source stock_movement_source NOT NULL,
    reference_id INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);
-- Sales Documents (with partner versioning columns)
CREATE TABLE quotes (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    quote_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    tva INTEGER REFERENCES tax(id),
    total_ttc NUMERIC NOT NULL,
    status sales_quote_status NOT NULL DEFAULT 'draft',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE quote_items (
    id SERIAL PRIMARY KEY,
    quote_id INTEGER REFERENCES quotes(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0,
    price NUMERIC(20, 2) NOT NULL DEFAULT 0,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE sales_delivery_notes (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC NOT NULL,
    tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    notes TEXT,
    status delivery_note_status NOT NULL DEFAULT 'draft',
    invoiced BOOLEAN DEFAULT FALSE,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sales_delivery_note_items (
    id SERIAL PRIMARY KEY,
    delivery_note_id INTEGER REFERENCES sales_delivery_notes(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);
CREATE TABLE sales_invoices (
    id SERIAL PRIMARY KEY,
    warehouse_id INTEGER REFERENCES warehouses(id),
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status invoice_status NOT NULL DEFAULT 'unpaid',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sales_invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE sales_returns (
    id SERIAL PRIMARY KEY,
    return_number INTEGER UNIQUE,
    return_date TIMESTAMP DEFAULT NOW(),
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    reason TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sales_return_items (
    id SERIAL PRIMARY KEY,
    return_id INTEGER REFERENCES sales_returns(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Purchase Documents (with partner versioning columns)
CREATE TABLE purchase_orders (
    id SERIAL PRIMARY KEY,
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    order_id TEXT NOT NULL,
    order_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    status purchase_order_status NOT NULL DEFAULT 'draft',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE purchase_delivery_notes (
    id SERIAL PRIMARY KEY,
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    delivery_note_id TEXT NOT NULL,
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    notes TEXT,
    status purchase_delivery_status NOT NULL DEFAULT 'pending',
    invoiced BOOLEAN DEFAULT FALSE,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_delivery_note_items (
    id SERIAL PRIMARY KEY,
    delivery_note_id INTEGER REFERENCES purchase_delivery_notes(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);
CREATE TABLE purchase_invoices (
    id SERIAL PRIMARY KEY,
    warehouse_id INTEGER REFERENCES warehouses(id),
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    invoice_id TEXT NOT NULL,
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status purchase_invoice_status NOT NULL DEFAULT 'unpaid',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES purchase_invoices(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE purchase_returns (
    id SERIAL PRIMARY KEY,
    return_id TEXT NOT NULL,
    return_number INTEGER UNIQUE,
    return_date TIMESTAMP DEFAULT NOW(),
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    status delivery_note_status NOT NULL DEFAULT 'draft',
    reason TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_return_items (
    id SERIAL PRIMARY KEY,
    return_id INTEGER REFERENCES purchase_returns(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Payments
CREATE TABLE customer_payments (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES sales_invoices(id),
    amount NUMERIC NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE supplier_payments (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES purchase_invoices(id),
    amount NUMERIC NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS payment_methods (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Budgeting Module
CREATE TABLE workers (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    role VARCHAR(100),
    salary NUMERIC(15, 2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'active',
    hire_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'todo',
    -- 'todo', 'in_progress', 'review', 'done'
    priority VARCHAR(50) DEFAULT 'medium',
    position_index INTEGER DEFAULT 0,
    worker_id INTEGER REFERENCES workers(id) ON DELETE
    SET NULL,
        created_by INTEGER REFERENCES appuser(id),
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS budgets (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,

    year INTEGER NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    spent_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
        budget_id INTEGER REFERENCES budgets(id) ON DELETE
    SET NULL,
        type VARCHAR(20) DEFAULT 'one-time' CHECK (type IN ('one-time', 'monthly')),
        amount NUMERIC(20, 2) NOT NULL DEFAULT 0,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        description TEXT,
        payment_method payment_method DEFAULT 'cash',
        reference_number VARCHAR(100),
        created_by INTEGER REFERENCES appuser(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
);
-- Audit & Metadata
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    table_name TEXT,
    record_id INTEGER,
    operation TEXT,
    old_values JSONB,
    new_values JSONB,
    changed_by INTEGER REFERENCES appuser(id),
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE document_relationships (
    id SERIAL PRIMARY KEY,
    parent_document_type VARCHAR(50) NOT NULL,
    parent_document_id INTEGER NOT NULL,
    child_document_type VARCHAR(50) NOT NULL,
    child_document_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS document_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    content_html TEXT,
    is_default BOOLEAN DEFAULT false,
    created_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE notification (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    notification_type VARCHAR(50),
    related_entity_type VARCHAR(50),
    related_entity_id INTEGER,
    priority VARCHAR(20) DEFAULT 'LOW',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE notification_preference (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL,
    in_app_enabled BOOLEAN DEFAULT TRUE,
    desktop_enabled BOOLEAN DEFAULT FALSE,
    sound_enabled BOOLEAN DEFAULT FALSE,
    email_enabled BOOLEAN DEFAULT FALSE,
    whatsapp_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, notification_type)
);
CREATE TABLE scheduled_notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    notification_type VARCHAR(50),
    related_entity_type VARCHAR(50),
    related_entity_id INTEGER,
    priority VARCHAR(20) DEFAULT 'LOW',
    scheduled_for TIMESTAMP NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE settings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, category)
);
-- ============================================
-- 5. INDEXES
-- ============================================
-- Core Entity Indexes
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_tax ON products(tax_id);
CREATE INDEX idx_stock_product ON stock(product_id);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_warehouse ON stock_movements(warehouse_id);
-- Document Number Indexes
CREATE INDEX idx_quotes_number ON quotes(quote_number);
CREATE INDEX idx_sales_delivery_notes_number ON sales_delivery_notes(delivery_note_number);
CREATE INDEX idx_sales_invoices_number ON sales_invoices(invoice_number);
CREATE INDEX idx_purchase_orders_number ON purchase_orders(order_number);
CREATE INDEX idx_purchase_delivery_notes_number ON purchase_delivery_notes(delivery_note_number);
CREATE INDEX idx_purchase_invoices_number ON purchase_invoices(invoice_number);
-- Relationship & Status Indexes
CREATE INDEX idx_sales_invoices_customer ON sales_invoices(customer_id);
CREATE INDEX idx_purchase_invoices_supplier ON purchase_invoices(supplier_id);
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_sales_invoices_due_date ON sales_invoices(due_date);
CREATE INDEX idx_customer_payments_invoice ON customer_payments(invoice_id);
CREATE INDEX idx_supplier_payments_invoice ON supplier_payments(invoice_id);
CREATE INDEX idx_doc_rel_parent ON document_relationships(parent_document_id);
CREATE INDEX idx_doc_rel_child ON document_relationships(child_document_id);
-- Kit Indexes
CREATE INDEX idx_product_components_kit ON product_components(kit_product_id);
CREATE INDEX idx_product_components_component ON product_components(component_product_id);
-- Budget Indexes

CREATE INDEX idx_budgets_year ON budgets(year);

CREATE INDEX idx_expenses_budget ON expenses(budget_id);
CREATE INDEX idx_expenses_date ON expenses(date);
-- Audit & Relationship Performance
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_doc_rel_parent_composite ON document_relationships(parent_document_type, parent_document_id);
CREATE INDEX idx_doc_rel_child_composite ON document_relationships(child_document_type, child_document_id);
-- Profitability & Pricing Optimization
CREATE INDEX idx_sales_invoice_items_invoice ON sales_invoice_items(invoice_id);
CREATE INDEX idx_sales_invoice_items_product ON sales_invoice_items(product_id);
CREATE INDEX idx_purchase_delivery_note_items_product ON purchase_delivery_note_items(product_id);
-- ============================================
-- 6. FUNCTIONS & TRIGGERS (Core)
-- ============================================
-- Utility: Update Timestamp
CREATE OR REPLACE FUNCTION update_timestamp() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at := NOW();
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Audit Log Function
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
            WHEN TG_OP = 'INSERT' THEN COALESCE(NEW.updated_by, NEW.created_by)
            ELSE NEW.updated_by
        END
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Attach Update Timestamps
CREATE TRIGGER trg_appuser_updated BEFORE
UPDATE ON appuser FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_customers_updated BEFORE
UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_suppliers_updated BEFORE
UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_workers_updated BEFORE
UPDATE ON workers FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_products_updated BEFORE
UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_warehouses_updated BEFORE
UPDATE ON warehouses FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_quotes_updated BEFORE
UPDATE ON quotes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_sales_dn_updated BEFORE
UPDATE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_sales_inv_updated BEFORE
UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_budgets_updated BEFORE
UPDATE ON budgets FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_expenses_updated BEFORE
UPDATE ON expenses FOR EACH ROW EXECUTE FUNCTION update_timestamp();
-- Attach Audit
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
CREATE TRIGGER trg_products_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON products FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_workers_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON workers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_warehouses_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON warehouses FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_categories_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON categories FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_expenses_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON expenses FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_budgets_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON budgets FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_quotes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON quotes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_sales_delivery_notes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_sales_invoices_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purchase_orders_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_orders FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purchase_delivery_notes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purchase_invoices_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_tax_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON tax FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_customer_payments_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON customer_payments FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_supplier_payments_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON supplier_payments FOR EACH ROW EXECUTE FUNCTION audit_changes();
-- ============================================
-- 7. FUNCTIONS & TRIGGERS (Business Logic)
-- ============================================
-- A. DOCUMENT NUMBERING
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
CREATE TRIGGER trg_quotes_number BEFORE
INSERT ON quotes FOR EACH ROW EXECUTE FUNCTION fn_set_quote_number();
CREATE TRIGGER trg_sales_inv_number BEFORE
INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION fn_set_invoice_number();
CREATE TRIGGER trg_sales_dn_number BEFORE
INSERT ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_set_delivery_note_number();
CREATE TRIGGER trg_sales_return_number BEFORE
INSERT ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_set_return_number();
CREATE TRIGGER trg_purchase_order_number BEFORE
INSERT ON purchase_orders FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_order_number();
CREATE TRIGGER trg_purchase_dn_number BEFORE
INSERT ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_delivery_note_number();
CREATE TRIGGER trg_purchase_inv_number BEFORE
INSERT ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_invoice_number();
CREATE TRIGGER trg_purchase_return_number BEFORE
INSERT ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_return_number();
-- B. PARTNER SNAPSHOTTING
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
CREATE TRIGGER trg_snapshot_quotes BEFORE
INSERT ON quotes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_sales_dn BEFORE
INSERT ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_sales_inv BEFORE
INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_sales_ret BEFORE
INSERT ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_ord BEFORE
INSERT ON purchase_orders FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_dn BEFORE
INSERT ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_inv BEFORE
INSERT ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_ret BEFORE
INSERT ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
-- D. STOCK LOGIC
-- Init Stock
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
CREATE TRIGGER trg_init_cleanup_stock
AFTER
INSERT ON products FOR EACH ROW EXECUTE FUNCTION manage_product_stock_lifecycle();
-- WAC Calculation
CREATE OR REPLACE FUNCTION fn_calculate_wac(
        p_product_id INTEGER,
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
-- Unified Stock Sync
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
-- Handle Simple Products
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
-- Attach Stock Triggers
CREATE TRIGGER trg_stock_sales_dn
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_delivery_note_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_sales_inv
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_invoice_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_sales_ret
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON sales_return_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_purchase_dn
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_delivery_note_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_purchase_inv
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_invoice_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_purchase_ret
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON purchase_return_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
-- ============================================
-- 8. VIEWS
-- ============================================
CREATE OR REPLACE VIEW v_products AS
SELECT p.*,
    c.name as category_name,
    t.rate as tax_rate,
    (
        SELECT COALESCE(SUM(qty), 0)
        FROM stock
        WHERE product_id = p.id
    ) as total_stock
FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN tax t ON p.tax_id = t.id;
CREATE OR REPLACE VIEW v_sales_invoices_detailed AS
SELECT i.*,
    c.name as customer_name,
    (
        SELECT COUNT(*)
        FROM customer_payments
        WHERE invoice_id = i.id
    ) as payment_count,
    EXISTS (
        SELECT 1
        FROM document_relationships
        WHERE child_document_id = i.id
            AND child_document_type = 'sales_invoices'
            AND parent_document_type = 'sales_delivery_notes'
    ) as has_dn
FROM sales_invoices i
    LEFT JOIN customers c ON i.customer_id = c.id;
CREATE OR REPLACE VIEW v_stock_details AS
SELECT ROW_NUMBER() OVER(
        ORDER BY w.name,
            p.name
    ) as id,
    s.product_id,
    p.name as product_name,
    s.warehouse_id,
    w.name as warehouse_name,
    s.qty,
    p.stock_alert,
    CASE
        WHEN s.qty = 0 THEN 'OUT_OF_STOCK'
        WHEN s.qty <= p.stock_alert THEN 'LOW_STOCK'
        ELSE 'IN_STOCK'
    END as status
FROM stock s
    JOIN products p ON s.product_id = p.id
    JOIN warehouses w ON s.warehouse_id = w.id;
-- ============================================
-- 9. PAYMENT STATUS TRIGGERS (BONUS)
-- ============================================
-- Triggers to update invoice status based on payments
CREATE OR REPLACE FUNCTION fn_update_sales_invoice_status() RETURNS TRIGGER AS $$
DECLARE v_total_paid NUMERIC;
v_total_ttc NUMERIC;
v_invoice_id INTEGER;
BEGIN IF (TG_OP = 'DELETE') THEN v_invoice_id := OLD.invoice_id;
ELSE v_invoice_id := NEW.invoice_id;
END IF;
SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
FROM customer_payments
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
CREATE TRIGGER trg_update_sales_invoice_status
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON customer_payments FOR EACH ROW EXECUTE FUNCTION fn_update_sales_invoice_status();
CREATE OR REPLACE FUNCTION fn_update_purchase_invoice_status() RETURNS TRIGGER AS $$
DECLARE v_total_paid NUMERIC;
v_total_ttc NUMERIC;
v_invoice_id INTEGER;
BEGIN IF (TG_OP = 'DELETE') THEN v_invoice_id := OLD.invoice_id;
ELSE v_invoice_id := NEW.invoice_id;
END IF;
SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
FROM supplier_payments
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
CREATE TRIGGER trg_update_purchase_invoice_status
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON supplier_payments FOR EACH ROW EXECUTE FUNCTION fn_update_purchase_invoice_status();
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
        'hammou@gmail.com',
        'admin123',
        'admin'
    );
-- ============================================
-- 10. SEED DATA
-- ============================================
-- Tax Rates
INSERT INTO tax (name, rate, created_by)
VALUES ('TVA 20%', 20.00, 1),
    ('TVA 14%', 14.00, 1),
    ('TVA 10%', 10.00, 1),
    ('TVA 7%', 7.00, 1),
    ('Exonéré (0%)', 0.00, 1);
-- Categories
INSERT INTO categories (name, created_by)
VALUES ('Tubes PVC', 1),
    ('Raccords', 1),
    ('Vannes', 1),
    ('Quincaillerie', 1),
    ('Matériaux de construction', 1);
INSERT INTO payment_methods (name)
VALUES ('Cash'),
    ('Bank Transfer'),
    ('Cheque'),
    ('Credit Card'),
    ('LCR') ON CONFLICT (name) DO NOTHING;
-- Warehouses (Entrepôts)
INSERT INTO warehouses (name, location, created_by)
VALUES (
        'Entrepôt Principal (Casa)',
        'Casablanca, Zone Industrielle',
        1
    ),
    (
        'Dépôt Secondaire (Rabat)',
        'Rabat, Route de Kénitra',
        1
    ),
    ('Magasin Central', 'Centre Ville', 1);
-- Customers
INSERT INTO customers (
        name,
        type,
        balance,
        ice,
        phone,
        email,
        address,
        created_by
    )
VALUES (
        'Client Alpha SARL',
        'enterprise',
        0.00,
        '123456789012345',
        '0600112233',
        'contact@alpha.ma',
        'Casablanca',
        1
    ),
    (
        'M. Ahmed Benkirane',
        'person',
        0.00,
        NULL,
        '0611223344',
        'ahmed@email.com',
        'Rabat',
        1
    ),
    (
        'BTP Construction SA',
        'enterprise',
        5000.00,
        '987654321098765',
        '0522334455',
        'achats@btp.ma',
        'Tanger',
        1
    );
-- Suppliers
INSERT INTO suppliers (
        name,
        type,
        balance,
        ice,
        phone,
        email,
        address,
        created_by
    )
VALUES (
        'Fournisseur Industriel Maroc',
        'enterprise',
        0.00,
        '111222333444555',
        '0522111111',
        'commercial@fim.ma',
        'Casablanca',
        1
    ),
    (
        'Plastique & Raccords S.A',
        'enterprise',
        0.00,
        '555444333222111',
        '0522222222',
        'ventes@plastique.ma',
        'Mohammedia',
        1
    );
-- Products
INSERT INTO products (
        category_id,
        name,
        product_type,
        buy_price_ht,
        tax_id,
        buy_price_ttc,
        pricing,
        sell_price,
        stock_alert,
        created_by
    )
VALUES (
        1,
        'TUBE PVC PRESSION 06 BARS AC D',
        'simple',
        100.00,
        1,
        120.00,
        'fixed',
        150.00,
        50,
        1
    ),
    (
        1,
        'TUBE PVC PRESSION 10 BARS AC D',
        'simple',
        120.00,
        1,
        144.00,
        'fixed',
        180.00,
        50,
        1
    ),
    (
        2,
        'COUDE 90 PVC PRESSION D110',
        'simple',
        25.00,
        1,
        30.00,
        'fixed',
        40.00,
        100,
        1
    ),
    (
        3,
        'VANNE A BOISSEAU SPHÉRIQUE 2"',
        'simple',
        80.00,
        1,
        96.00,
        'fixed',
        120.00,
        20,
        1
    ),
    (
        5,
        'CIMENT CPJ 45 SAC 50KG',
        'simple',
        55.00,
        2,
        62.70,
        'fixed',
        70.00,
        200,
        1
    );
-- We just directly update the stock table to give initial quantities since it's seed data.
UPDATE stock
SET qty = 500
WHERE product_id = 1
    AND warehouse_id = 1;
UPDATE stock
SET qty = 300
WHERE product_id = 2
    AND warehouse_id = 1;
UPDATE stock
SET qty = 1000
WHERE product_id = 3
    AND warehouse_id = 1;
UPDATE stock
SET qty = 100
WHERE product_id = 4
    AND warehouse_id = 1;
UPDATE stock
SET qty = 600
WHERE product_id = 5
    AND warehouse_id = 1;
UPDATE stock
SET qty = 200
WHERE product_id = 1
    AND warehouse_id = 2;
UPDATE stock
SET qty = 150
WHERE product_id = 2
    AND warehouse_id = 2;
-- Bons (Sales Delivery Notes)
INSERT INTO sales_delivery_notes (
        customer_id,
        partner_name,
        partner_address,
        warehouse_id,
        date,
        total_ht,
        tva,
        total_ttc,
        status,
        invoiced,
        created_by
    )
VALUES (
        1,
        'Client Alpha SARL',
        'Casablanca',
        1,
        CURRENT_DATE - INTERVAL '5 days',
        1500.00,
        300.00,
        1800.00,
        'validated',
        false,
        1
    ),
    (
        3,
        'BTP Construction SA',
        'Tanger',
        1,
        CURRENT_DATE - INTERVAL '2 days',
        3500.00,
        700.00,
        4200.00,
        'validated',
        true,
        1
    );
INSERT INTO sales_delivery_note_items (
        delivery_note_id,
        product_id,
        qty,
        price,
        total,
        order_no
    )
VALUES (1, 1, 10, 150.00, 1500.00, 1),
    (2, 5, 50, 70.00, 3500.00, 1);
-- Factures (Sales Invoices)
-- Corresponding to Bon 2
INSERT INTO sales_invoices (
        warehouse_id,
        customer_id,
        partner_name,
        partner_address,
        date,
        due_date,
        total_ht,
        total_tva,
        total_ttc,
        amount_paid,
        status,
        created_by
    )
VALUES (
        1,
        3,
        'BTP Construction SA',
        'Tanger',
        CURRENT_DATE - INTERVAL '1 day',
        CURRENT_DATE + INTERVAL '29 days',
        3500.00,
        700.00,
        4200.00,
        0.00,
        'unpaid',
        1
    );
INSERT INTO sales_invoice_items (
        invoice_id,
        product_id,
        qty,
        price,
        total,
        order_no
    )
VALUES (1, 5, 50, 70.00, 3500.00, 1);
-- And link them using document_relationships
INSERT INTO document_relationships (
        parent_document_type,
        parent_document_id,
        child_document_type,
        child_document_id
    )
VALUES ('sales_delivery_notes', 2, 'sales_invoices', 1);
-- Bons de Réception (Purchase Delivery Notes)
INSERT INTO purchase_delivery_notes (
        supplier_id,
        partner_name,
        partner_address,
        warehouse_id,
        delivery_note_id,
        date,
        total_ht,
        total_ttc,
        status,
        invoiced,
        created_by
    )
VALUES (
        1,
        'Fournisseur Industriel Maroc',
        'Casablanca',
        1,
        'BR-2023-001',
        CURRENT_DATE - INTERVAL '10 days',
        5000.00,
        6000.00,
        'received',
        false,
        1
    );
INSERT INTO purchase_delivery_note_items (
        delivery_note_id,
        product_id,
        qty,
        price,
        total,
        order_no
    )
VALUES (1, 1, 50, 100.00, 5000.00, 1);
=======
-- =============================================================================
-- ERP DATABASE SCHEMA (FINAL CONSOLIDATED VERSION)
-- Includes:
-- - Base Schema (Auth, Partners, Products, Documents)
-- - Stock Logic (Warehouses, Movements, Triggers, WAC)
-- - Document Numbering (Sequences)
-- - Partner Versioning (Snapshotting partner details on documents)
-- - Audit Logging & Metadata
-- - Box/Composed Product Management (Virtual Stock)
-- - Cascading Deletes for Product/Warehouse cleanup
-- =============================================================================

DROP SCHEMA public CASCADE;
CREATE SCHEMA public AUTHORIZATION postgres;

-- ============================================
-- 1. ENUM TYPES
-- ============================================
CREATE TYPE partner_type AS ENUM ('person', 'enterprise', 'association');
CREATE TYPE pricing_method AS ENUM ('fixed', 'percentage');
CREATE TYPE sales_quote_status AS ENUM ('draft', 'accepted', 'rejected');
CREATE TYPE delivery_note_status AS ENUM ('draft', 'validated');
CREATE TYPE invoice_status AS ENUM ('draft', 'paid', 'unpaid', 'partial', 'overdue');
CREATE TYPE purchase_order_status AS ENUM ('draft', 'ordered', 'received');
CREATE TYPE purchase_delivery_status AS ENUM ('received', 'pending');
CREATE TYPE purchase_invoice_status AS ENUM ('draft', 'unpaid', 'paid', 'partial');
CREATE TYPE stock_movement_type AS ENUM ('in', 'out');
CREATE TYPE stock_movement_source AS ENUM ('sale', 'purchase', 'manual');
CREATE TYPE payment_method AS ENUM ('cash', 'card', 'bank', 'cheque');
CREATE TYPE product_type AS ENUM ('simple', 'composed', 'service');

-- ============================================
-- 2. SEQUENCES (Starting at 1000)
-- ============================================
CREATE SEQUENCE IF NOT EXISTS sales_quotes_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_invoices_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_delivery_notes_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_returns_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_order_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_delivery_note_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_invoice_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS purchase_return_number_seq START 1000;

-- ============================================
-- 3. TABLES
-- ============================================

-- Auth & Users
CREATE TABLE appuser (
    id SERIAL PRIMARY KEY,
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

-- Core Entities
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    type partner_type,
    balance NUMERIC(20, 2) DEFAULT 0,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    type partner_type,
    balance NUMERIC(20, 2) DEFAULT 0,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE workers (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    role VARCHAR(50),
    salary DECIMAL(10, 2) NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Inventory & Products
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tax (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    rate DECIMAL(5, 2) NOT NULL UNIQUE,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(200) NOT NULL,
    image_url TEXT,
    image_data BYTEA,
    product_type product_type NOT NULL DEFAULT 'simple',
    buy_price_ht NUMERIC(20, 2) NOT NULL,
    tax_id INTEGER REFERENCES tax(id) ON DELETE SET NULL,
    buy_price_ttc NUMERIC(20, 2) NOT NULL,
    pricing pricing_method NOT NULL,
    percentage NUMERIC(5, 2) DEFAULT -1,
    sell_price NUMERIC(20, 2) NOT NULL,
    stock_alert NUMERIC(20, 2) DEFAULT 0,
    installation_cost NUMERIC(20, 2) DEFAULT 0,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE product_components (
    id SERIAL PRIMARY KEY,
    kit_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    component_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity NUMERIC(20, 3) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(kit_product_id, component_product_id)
);

CREATE TABLE boxes (
    id SERIAL PRIMARY KEY,
    simple_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    box_product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    quantity NUMERIC(20, 3) NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE warehouses (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(200),
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE stock (
    warehouse_id INTEGER REFERENCES warehouses(id),
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0 CHECK (qty >= 0),
    PRIMARY KEY (warehouse_id, product_id)
);

CREATE TABLE stock_movements (
    id SERIAL PRIMARY KEY,
    warehouse_id INTEGER REFERENCES warehouses(id),
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    qty NUMERIC(12, 3) NOT NULL,
    type stock_movement_type NOT NULL,
    source stock_movement_source NOT NULL,
    reference_id INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Sales Documents
CREATE TABLE quotes (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    quote_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    tva INTEGER REFERENCES tax(id),
    total_ttc NUMERIC NOT NULL,
    status sales_quote_status NOT NULL DEFAULT 'draft',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE quote_items (
    id SERIAL PRIMARY KEY,
    quote_id INTEGER REFERENCES quotes(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0,
    price NUMERIC(20, 2) NOT NULL DEFAULT 0,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);

CREATE TABLE sales_delivery_notes (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC NOT NULL,
    tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    notes TEXT,
    status delivery_note_status NOT NULL DEFAULT 'draft',
    invoiced BOOLEAN DEFAULT FALSE,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE sales_delivery_note_items (
    id SERIAL PRIMARY KEY,
    delivery_note_id INTEGER REFERENCES sales_delivery_notes(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);

CREATE TABLE sales_invoices (
    id SERIAL PRIMARY KEY,
    warehouse_id INTEGER REFERENCES warehouses(id),
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status invoice_status NOT NULL DEFAULT 'unpaid',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE sales_invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);

CREATE TABLE sales_returns (
    id SERIAL PRIMARY KEY,
    return_number INTEGER UNIQUE,
    return_date TIMESTAMP DEFAULT NOW(),
    customer_id INTEGER REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    reason TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE sales_return_items (
    id SERIAL PRIMARY KEY,
    return_id INTEGER REFERENCES sales_returns(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);

-- Purchase Documents
CREATE TABLE purchase_orders (
    id SERIAL PRIMARY KEY,
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    order_id TEXT NOT NULL,
    order_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    status purchase_order_status NOT NULL DEFAULT 'draft',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE purchase_order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);

CREATE TABLE purchase_delivery_notes (
    id SERIAL PRIMARY KEY,
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    delivery_note_id TEXT NOT NULL,
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    notes TEXT,
    status purchase_delivery_status NOT NULL DEFAULT 'pending',
    invoiced BOOLEAN DEFAULT FALSE,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE purchase_delivery_note_items (
    id SERIAL PRIMARY KEY,
    delivery_note_id INTEGER REFERENCES purchase_delivery_notes(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);

CREATE TABLE purchase_invoices (
    id SERIAL PRIMARY KEY,
    warehouse_id INTEGER REFERENCES warehouses(id),
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    invoice_id TEXT NOT NULL,
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status purchase_invoice_status NOT NULL DEFAULT 'unpaid',
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE purchase_invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES purchase_invoices(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);

CREATE TABLE purchase_returns (
    id SERIAL PRIMARY KEY,
    return_id TEXT NOT NULL,
    return_number INTEGER UNIQUE,
    return_date TIMESTAMP DEFAULT NOW(),
    supplier_id INTEGER REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id INTEGER REFERENCES warehouses(id),
    status delivery_note_status NOT NULL DEFAULT 'draft',
    reason TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE purchase_return_items (
    id SERIAL PRIMARY KEY,
    return_id INTEGER REFERENCES purchase_returns(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);

-- Payments
CREATE TABLE customer_payments (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES sales_invoices(id),
    amount NUMERIC NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE supplier_payments (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES purchase_invoices(id),
    amount NUMERIC NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER REFERENCES appuser(id),
    updated_by INTEGER REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Budgeting Module
CREATE TABLE budget_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE budgets (
    id SERIAL PRIMARY KEY,
    category_id INTEGER REFERENCES budget_categories(id) ON DELETE CASCADE,
    amount NUMERIC(20, 2) NOT NULL DEFAULT 0,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    notes TEXT,
    created_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT valid_period CHECK (end_date >= start_date)
);

CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
    category_id INTEGER REFERENCES budget_categories(id) ON DELETE SET NULL,
    budget_id INTEGER REFERENCES budgets(id) ON DELETE SET NULL,
    type VARCHAR(20) DEFAULT 'one-time' CHECK (type IN ('one-time', 'monthly')),
    amount NUMERIC(20, 2) NOT NULL DEFAULT 0,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    payment_method payment_method DEFAULT 'cash',
    reference_number VARCHAR(100),
    created_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Audit & Metadata
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    table_name TEXT,
    record_id INTEGER,
    operation TEXT,
    old_values JSONB,
    new_values JSONB,
    changed_by INTEGER REFERENCES appuser(id),
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE document_relationships (
    id SERIAL PRIMARY KEY,
    parent_document_type VARCHAR(50) NOT NULL,
    parent_document_id INTEGER NOT NULL,
    child_document_type VARCHAR(50) NOT NULL,
    child_document_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notification (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    notification_type VARCHAR(50),
    related_entity_type VARCHAR(50),
    related_entity_id INTEGER,
    priority VARCHAR(20) DEFAULT 'LOW',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notification_preference (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL,
    in_app_enabled BOOLEAN DEFAULT TRUE,
    desktop_enabled BOOLEAN DEFAULT FALSE,
    sound_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, notification_type)
);

CREATE TABLE settings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES appuser(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, category)
);

-- ============================================
-- 4. INDEXES
-- ============================================

-- Core Entity Indexes
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_tax ON products(tax_id);
CREATE INDEX idx_stock_product ON stock(product_id);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_warehouse ON stock_movements(warehouse_id);

-- Document Number Indexes
CREATE INDEX idx_quotes_number ON quotes(quote_number);
CREATE INDEX idx_sales_delivery_notes_number ON sales_delivery_notes(delivery_note_number);
CREATE INDEX idx_sales_invoices_number ON sales_invoices(invoice_number);
CREATE INDEX idx_purchase_orders_number ON purchase_orders(order_number);
CREATE INDEX idx_purchase_delivery_notes_number ON purchase_delivery_notes(delivery_note_number);
CREATE INDEX idx_purchase_invoices_number ON purchase_invoices(invoice_number);

-- Relationship & Status Indexes
CREATE INDEX idx_sales_invoices_customer ON sales_invoices(customer_id);
CREATE INDEX idx_purchase_invoices_supplier ON purchase_invoices(supplier_id);
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_sales_invoices_due_date ON sales_invoices(due_date);
CREATE INDEX idx_customer_payments_invoice ON customer_payments(invoice_id);
CREATE INDEX idx_supplier_payments_invoice ON supplier_payments(invoice_id);
CREATE INDEX idx_doc_rel_parent ON document_relationships(parent_document_id);
CREATE INDEX idx_doc_rel_child ON document_relationships(child_document_id);

-- Kit & Audit Performance
CREATE INDEX idx_product_components_kit ON product_components(kit_product_id);
CREATE INDEX idx_product_components_component ON product_components(component_product_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_doc_rel_parent_composite ON document_relationships(parent_document_type, parent_document_id);
CREATE INDEX idx_doc_rel_child_composite ON document_relationships(child_document_type, child_document_id);

-- Optimization for Profitability & Analysis
CREATE INDEX idx_sales_invoice_items_invoice ON sales_invoice_items(invoice_id);
CREATE INDEX idx_sales_invoice_items_product ON sales_invoice_items(product_id);
CREATE INDEX idx_purchase_delivery_note_items_product ON purchase_delivery_note_items(product_id);

-- ============================================
-- 5. FUNCTIONS & TRIGGERS
-- ============================================

-- Utility: Update Timestamp
CREATE OR REPLACE FUNCTION update_timestamp() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at := NOW();
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Audit Log Function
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
            WHEN TG_OP = 'INSERT' THEN COALESCE(NEW.updated_by, NEW.created_by)
            ELSE NEW.updated_by
        END
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Document Numbering Functions
CREATE OR REPLACE FUNCTION fn_set_quote_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.quote_number IS NULL THEN NEW.quote_number := nextval('sales_quotes_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_invoice_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.invoice_number IS NULL THEN NEW.invoice_number := nextval('sales_invoices_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_delivery_note_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.delivery_note_number IS NULL THEN NEW.delivery_note_number := nextval('sales_delivery_notes_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_return_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.return_number IS NULL THEN NEW.return_number := nextval('sales_returns_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_purchase_order_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.order_number IS NULL THEN NEW.order_number := nextval('purchase_order_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_purchase_delivery_note_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.delivery_note_number IS NULL THEN NEW.delivery_note_number := nextval('purchase_delivery_note_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_purchase_invoice_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.invoice_number IS NULL THEN NEW.invoice_number := nextval('purchase_invoice_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION fn_set_purchase_return_number() RETURNS TRIGGER AS $$ BEGIN IF NEW.return_number IS NULL THEN NEW.return_number := nextval('purchase_return_number_seq'); END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;

-- Partner Snapshotting
CREATE OR REPLACE FUNCTION fn_snapshot_partner_details() RETURNS TRIGGER AS $$ BEGIN
    IF TG_TABLE_NAME IN ('quotes', 'sales_delivery_notes', 'sales_invoices', 'sales_returns') THEN
        SELECT name, address INTO NEW.partner_name, NEW.partner_address FROM customers WHERE id = NEW.customer_id;
    ELSIF TG_TABLE_NAME IN ('purchase_orders', 'purchase_delivery_notes', 'purchase_invoices', 'purchase_returns') THEN
        SELECT name, address INTO NEW.partner_name, NEW.partner_address FROM suppliers WHERE id = NEW.supplier_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Stock Logic: Lifecycle
CREATE OR REPLACE FUNCTION manage_product_stock_lifecycle() RETURNS TRIGGER AS $$ BEGIN IF (TG_OP = 'INSERT') THEN IF NEW.product_type = 'service' THEN RETURN NEW; END IF; INSERT INTO stock (warehouse_id, product_id, qty) SELECT id, NEW.id, 0 FROM warehouses; RETURN NEW; END IF; return NULL; END; $$ LANGUAGE plpgsql;

-- Stock Logic: WAC Calculation
CREATE OR REPLACE FUNCTION fn_calculate_wac(p_product_id INTEGER, p_new_qty NUMERIC, p_new_price NUMERIC) RETURNS VOID AS $$
DECLARE v_current_stock NUMERIC; v_current_price NUMERIC; v_new_wac NUMERIC;
BEGIN
    SELECT COALESCE(SUM(qty), 0) INTO v_current_stock FROM stock WHERE product_id = p_product_id;
    SELECT buy_price_ht INTO v_current_price FROM products WHERE id = p_product_id;
    IF v_current_stock + p_new_qty > 0 THEN 
        v_new_wac := ((v_current_stock * v_current_price) + (p_new_qty * p_new_price)) / (v_current_stock + p_new_qty);
        UPDATE products SET buy_price_ht = v_new_wac WHERE id = p_product_id;
    END IF;
END; $$ LANGUAGE plpgsql;

-- Stock Logic: Unified Sync
CREATE OR REPLACE FUNCTION fn_sync_stock_common() RETURNS TRIGGER AS $$
DECLARE v_warehouse_id INTEGER; v_factor INTEGER; v_item RECORD; v_is_direct BOOLEAN := TRUE; v_status TEXT; v_product_type product_type; v_comp RECORD;
BEGIN 
    v_item := COALESCE(NEW, OLD);
    SELECT product_type INTO v_product_type FROM products WHERE id = v_item.product_id;
    CASE TG_TABLE_NAME
        WHEN 'sales_delivery_note_items' THEN SELECT warehouse_id, status::text INTO v_warehouse_id, v_status FROM sales_delivery_notes WHERE id = v_item.delivery_note_id; v_factor := -1;
        WHEN 'purchase_delivery_note_items' THEN SELECT warehouse_id, status::text INTO v_warehouse_id, v_status FROM purchase_delivery_notes WHERE id = v_item.delivery_note_id; v_factor := 1;
        WHEN 'sales_return_items' THEN SELECT warehouse_id, status::text INTO v_warehouse_id, v_status FROM sales_returns WHERE id = v_item.return_id; v_factor := 1;
        WHEN 'purchase_return_items' THEN SELECT warehouse_id, status::text INTO v_warehouse_id, v_status FROM purchase_returns WHERE id = v_item.return_id; v_factor := -1;
        WHEN 'sales_invoice_items' THEN SELECT warehouse_id, status::text INTO v_warehouse_id, v_status FROM sales_invoices WHERE id = v_item.invoice_id; SELECT NOT EXISTS (SELECT 1 FROM document_relationships WHERE child_document_id = v_item.invoice_id AND child_document_type = 'sales_invoices' AND parent_document_type = 'sales_delivery_notes') INTO v_is_direct; v_factor := -1;
        WHEN 'purchase_invoice_items' THEN SELECT warehouse_id, status::text INTO v_warehouse_id, v_status FROM purchase_invoices WHERE id = v_item.invoice_id; SELECT NOT EXISTS (SELECT 1 FROM document_relationships WHERE child_document_id = v_item.invoice_id AND child_document_type = 'purchase_invoices' AND parent_document_type = 'purchase_delivery_notes') INTO v_is_direct; v_factor := 1;
        ELSE RETURN v_item;
    END CASE;
    IF NOT v_is_direct OR v_warehouse_id IS NULL OR v_status IN ('draft', 'pending') THEN RETURN v_item; END IF;
    IF v_product_type = 'composed' THEN 
        FOR v_comp IN SELECT component_product_id, quantity FROM product_components WHERE kit_product_id = v_item.product_id LOOP
            INSERT INTO stock (product_id, warehouse_id, qty) VALUES (v_comp.component_product_id, v_warehouse_id, v_item.qty * v_comp.quantity * v_factor)
            ON CONFLICT (product_id, warehouse_id) DO UPDATE SET qty = stock.qty + (v_item.qty * v_comp.quantity * v_factor);
        END LOOP;
        RETURN v_item;
    ELSIF v_product_type = 'service' THEN RETURN v_item; END IF;
    IF (TG_OP = 'INSERT') THEN 
        IF v_factor = 1 THEN PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price); END IF;
        INSERT INTO stock (product_id, warehouse_id, qty) VALUES (NEW.product_id, v_warehouse_id, NEW.qty * v_factor)
        ON CONFLICT (product_id, warehouse_id) DO UPDATE SET qty = stock.qty + (NEW.qty * v_factor);
        INSERT INTO stock_movements (warehouse_id, product_id, qty, type, source, reference_id)
        VALUES (v_warehouse_id, NEW.product_id, NEW.qty, CASE WHEN v_factor = 1 THEN 'in'::stock_movement_type ELSE 'out'::stock_movement_type END, CASE WHEN v_factor = 1 THEN 'purchase'::stock_movement_source ELSE 'sale'::stock_movement_source END, v_item.id);
    ELSIF (TG_OP = 'UPDATE') THEN 
        IF v_factor = 1 AND (OLD.qty != NEW.qty OR OLD.price != NEW.price) THEN PERFORM fn_calculate_wac(NEW.product_id, NEW.qty, NEW.price); END IF;
        UPDATE stock SET qty = qty - (OLD.qty * v_factor) + (NEW.qty * v_factor) WHERE product_id = NEW.product_id AND warehouse_id = v_warehouse_id;
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE stock SET qty = qty - (OLD.qty * v_factor) WHERE product_id = OLD.product_id AND warehouse_id = v_warehouse_id;
    END IF;
    RETURN v_item;
END; $$ LANGUAGE plpgsql;

-- Box Management Logic
CREATE OR REPLACE FUNCTION fn_sync_box_product() RETURNS TRIGGER AS $$
DECLARE v_simple_name TEXT; v_box_product_id INTEGER; v_qty_int INTEGER;
BEGIN
    v_qty_int := NEW.quantity::INTEGER;
    IF (TG_OP = 'INSERT') THEN
        SELECT name INTO v_simple_name FROM products WHERE id = NEW.simple_product_id;
        INSERT INTO products (name, product_type, category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, sell_price, stock_alert, created_by)
        SELECT v_simple_name || ' | ' || v_qty_int || ' unities', 'composed', category_id, tax_id, 0, 0, 'fixed', sell_price * NEW.quantity, 0, NEW.created_by FROM products WHERE id = NEW.simple_product_id
        RETURNING id INTO v_box_product_id;
        INSERT INTO product_components (kit_product_id, component_product_id, quantity) VALUES (v_box_product_id, NEW.simple_product_id, NEW.quantity);
        UPDATE boxes SET box_product_id = v_box_product_id WHERE id = NEW.id;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF OLD.quantity != NEW.quantity THEN
            SELECT name INTO v_simple_name FROM products WHERE id = NEW.simple_product_id;
            UPDATE products SET name = v_simple_name || ' | ' || v_qty_int || ' unities', sell_price = (SELECT sell_price FROM products WHERE id = NEW.simple_product_id) * NEW.quantity WHERE id = NEW.box_product_id;
            UPDATE product_components SET quantity = NEW.quantity WHERE kit_product_id = NEW.box_product_id AND component_product_id = NEW.simple_product_id;
        END IF;
    ELSIF (TG_OP = 'DELETE') THEN
        DELETE FROM products WHERE id = OLD.box_product_id;
    END IF;
    RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_sync_boxes_on_product_name_change() RETURNS TRIGGER AS $$ BEGIN IF OLD.name != NEW.name THEN UPDATE products SET name = NEW.name || ' | ' || b.quantity::INTEGER || ' unities' FROM boxes b WHERE products.id = b.box_product_id AND b.simple_product_id = NEW.id; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;

-- Payment Status Updates
CREATE OR REPLACE FUNCTION fn_update_sales_invoice_status() RETURNS TRIGGER AS $$
DECLARE v_total_paid NUMERIC; v_total_ttc NUMERIC; v_invoice_id INTEGER;
BEGIN 
    v_invoice_id := CASE WHEN (TG_OP = 'DELETE') THEN OLD.invoice_id ELSE NEW.invoice_id END;
    SELECT COALESCE(SUM(amount), 0) INTO v_total_paid FROM customer_payments WHERE invoice_id = v_invoice_id;
    SELECT total_ttc INTO v_total_ttc FROM sales_invoices WHERE id = v_invoice_id;
    UPDATE sales_invoices SET amount_paid = v_total_paid, status = CASE WHEN v_total_paid >= v_total_ttc THEN 'paid'::invoice_status WHEN v_total_paid > 0 THEN 'partial'::invoice_status ELSE 'unpaid'::invoice_status END WHERE id = v_invoice_id;
    RETURN NULL;
END; $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_update_purchase_invoice_status() RETURNS TRIGGER AS $$
DECLARE v_total_paid NUMERIC; v_total_ttc NUMERIC; v_invoice_id INTEGER;
BEGIN 
    v_invoice_id := CASE WHEN (TG_OP = 'DELETE') THEN OLD.invoice_id ELSE NEW.invoice_id END;
    SELECT COALESCE(SUM(amount), 0) INTO v_total_paid FROM supplier_payments WHERE invoice_id = v_invoice_id;
    SELECT total_ttc INTO v_total_ttc FROM purchase_invoices WHERE id = v_invoice_id;
    UPDATE purchase_invoices SET amount_paid = v_total_paid, status = CASE WHEN v_total_paid >= v_total_ttc THEN 'paid'::purchase_invoice_status WHEN v_total_paid > 0 THEN 'partial'::purchase_invoice_status ELSE 'unpaid'::purchase_invoice_status END WHERE id = v_invoice_id;
    RETURN NULL;
END; $$ LANGUAGE plpgsql;

-- ============================================
-- 6. ATTACH TRIGGERS
-- ============================================

-- Timestamps
CREATE TRIGGER trg_appuser_updated BEFORE UPDATE ON appuser FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_suppliers_updated BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_workers_updated BEFORE UPDATE ON workers FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_warehouses_updated BEFORE UPDATE ON warehouses FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_quotes_updated BEFORE UPDATE ON quotes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_sales_dn_updated BEFORE UPDATE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_sales_inv_updated BEFORE UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_budget_categories_updated BEFORE UPDATE ON budget_categories FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_budgets_updated BEFORE UPDATE ON budgets FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_expenses_updated BEFORE UPDATE ON expenses FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_boxes_updated BEFORE UPDATE ON boxes FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- Auditing
CREATE TRIGGER trg_customers_audit AFTER INSERT OR UPDATE OR DELETE ON customers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_suppliers_audit AFTER INSERT OR UPDATE OR DELETE ON suppliers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_products_audit AFTER INSERT OR UPDATE OR DELETE ON products FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_workers_audit AFTER INSERT OR UPDATE OR DELETE ON workers FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_warehouses_audit AFTER INSERT OR UPDATE OR DELETE ON warehouses FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_categories_audit AFTER INSERT OR UPDATE OR DELETE ON categories FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_expenses_audit AFTER INSERT OR UPDATE OR DELETE ON expenses FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_budgets_audit AFTER INSERT OR UPDATE OR DELETE ON budgets FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_quotes_audit AFTER INSERT OR UPDATE OR DELETE ON quotes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_sales_delivery_notes_audit AFTER INSERT OR UPDATE OR DELETE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_sales_invoices_audit AFTER INSERT OR UPDATE OR DELETE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purchase_orders_audit AFTER INSERT OR UPDATE OR DELETE ON purchase_orders FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purchase_delivery_notes_audit AFTER INSERT OR UPDATE OR DELETE ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_purchase_invoices_audit AFTER INSERT OR UPDATE OR DELETE ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_tax_audit AFTER INSERT OR UPDATE OR DELETE ON tax FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_customer_payments_audit AFTER INSERT OR UPDATE OR DELETE ON customer_payments FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_supplier_payments_audit AFTER INSERT OR UPDATE OR DELETE ON supplier_payments FOR EACH ROW EXECUTE FUNCTION audit_changes();
CREATE TRIGGER trg_boxes_audit AFTER INSERT OR UPDATE OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION audit_changes();

-- Document Numbering (BEFORE INSERT)
CREATE TRIGGER trg_quotes_number BEFORE INSERT ON quotes FOR EACH ROW EXECUTE FUNCTION fn_set_quote_number();
CREATE TRIGGER trg_sales_inv_number BEFORE INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION fn_set_invoice_number();
CREATE TRIGGER trg_sales_dn_number BEFORE INSERT ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_set_delivery_note_number();
CREATE TRIGGER trg_sales_return_number BEFORE INSERT ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_set_return_number();
CREATE TRIGGER trg_purchase_order_number BEFORE INSERT ON purchase_orders FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_order_number();
CREATE TRIGGER trg_purchase_dn_number BEFORE INSERT ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_delivery_note_number();
CREATE TRIGGER trg_purchase_inv_number BEFORE INSERT ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_invoice_number();
CREATE TRIGGER trg_purchase_return_number BEFORE INSERT ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_set_purchase_return_number();

-- Snapshots (BEFORE INSERT)
CREATE TRIGGER trg_snapshot_quotes BEFORE INSERT ON quotes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_sales_dn BEFORE INSERT ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_sales_inv BEFORE INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_sales_ret BEFORE INSERT ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_ord BEFORE INSERT ON purchase_orders FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_dn BEFORE INSERT ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_inv BEFORE INSERT ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();
CREATE TRIGGER trg_snapshot_purchase_ret BEFORE INSERT ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_snapshot_partner_details();

-- Stock Sync (AFTER I/U/D)
CREATE TRIGGER trg_init_cleanup_stock AFTER INSERT ON products FOR EACH ROW EXECUTE FUNCTION manage_product_stock_lifecycle();
CREATE TRIGGER trg_stock_sales_dn AFTER INSERT OR UPDATE OR DELETE ON sales_delivery_note_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_sales_inv AFTER INSERT OR UPDATE OR DELETE ON sales_invoice_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_sales_ret AFTER INSERT OR UPDATE OR DELETE ON sales_return_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_purchase_dn AFTER INSERT OR UPDATE OR DELETE ON purchase_delivery_note_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_purchase_inv AFTER INSERT OR UPDATE OR DELETE ON purchase_invoice_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();
CREATE TRIGGER trg_stock_purchase_ret AFTER INSERT OR UPDATE OR DELETE ON purchase_return_items FOR EACH ROW EXECUTE FUNCTION fn_sync_stock_common();

-- Box Sync (AFTER I/U/D)
CREATE TRIGGER trg_sync_box_product AFTER INSERT OR UPDATE OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION fn_sync_box_product();
CREATE TRIGGER trg_sync_boxes_on_product_name_change AFTER UPDATE ON products FOR EACH ROW EXECUTE FUNCTION fn_sync_boxes_on_product_name_change();

-- Payment Status (AFTER I/U/D)
CREATE TRIGGER trg_update_sales_invoice_status AFTER INSERT OR UPDATE OR DELETE ON customer_payments FOR EACH ROW EXECUTE FUNCTION fn_update_sales_invoice_status();
CREATE TRIGGER trg_update_purchase_invoice_status AFTER INSERT OR UPDATE OR DELETE ON supplier_payments FOR EACH ROW EXECUTE FUNCTION fn_update_purchase_invoice_status();

-- ============================================
-- 7. VIEWS
-- ============================================

CREATE OR REPLACE VIEW v_products AS
SELECT p.*,
    c.name as category_name,
    t.rate as tax_rate,
    CASE
        WHEN p.product_type = 'composed' AND EXISTS (SELECT 1 FROM boxes b WHERE b.box_product_id = p.id) THEN 
            (SELECT FLOOR(COALESCE(SUM(s.qty), 0) / NULLIF(b.quantity, 0)) FROM boxes b JOIN stock s ON s.product_id = b.simple_product_id WHERE b.box_product_id = p.id GROUP BY b.quantity)
        ELSE (SELECT COALESCE(SUM(qty), 0) FROM stock WHERE product_id = p.id)
    END as total_stock
FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN tax t ON p.tax_id = t.id;

CREATE OR REPLACE VIEW v_sales_invoices_detailed AS
SELECT i.*, c.name as customer_name,
    (SELECT COUNT(*) FROM customer_payments WHERE invoice_id = i.id) as payment_count,
    EXISTS (SELECT 1 FROM document_relationships WHERE child_document_id = i.id AND child_document_type = 'sales_invoices' AND parent_document_type = 'sales_delivery_notes') as has_dn
FROM sales_invoices i
    LEFT JOIN customers c ON i.customer_id = c.id;

CREATE OR REPLACE VIEW v_stock_details AS
SELECT ROW_NUMBER() OVER(ORDER BY w.name, p.name) as id,
    s.product_id, p.name as product_name, s.warehouse_id, w.name as warehouse_name, s.qty, p.stock_alert,
    CASE WHEN s.qty = 0 THEN 'OUT_OF_STOCK' WHEN s.qty <= p.stock_alert THEN 'LOW_STOCK' ELSE 'IN_STOCK' END as status
FROM stock s JOIN products p ON s.product_id = p.id JOIN warehouses w ON s.warehouse_id = w.id;

-- ============================================
-- 8. SEED DATA
-- ============================================
INSERT INTO appuser (first_name, last_name, username, email, password, role)
VALUES ('Mohamed', 'HAMMOU', 'admin', 'hammou@gmail.com', 'admin123', 'admin');
>>>>>>> d0ef895c07abf6ba29af35dbc40564f21e4481ce
