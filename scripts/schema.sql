-- =============================================================================
-- ERP DATABASE SCHEMA (MERGED & CONSOLIDATED)
-- Includes:
-- - Base Schema (Auth, Partners, Products, Documents)
-- - Stock Logic (Warehouses, Movements, Triggers)
-- - Document Numbering (Sequences)
-- - Boxes Management (Dedicated 'box' type & logic)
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
CREATE TYPE invoice_status AS ENUM ('draft', 'paid', 'unpaid', 'partial');
CREATE TYPE purchase_order_status AS ENUM ('draft', 'ordered', 'received');
CREATE TYPE purchase_delivery_status AS ENUM ('received', 'pending');
CREATE TYPE purchase_invoice_status AS ENUM ('draft', 'unpaid', 'paid', 'partial');
CREATE TYPE stock_movement_type AS ENUM ('in', 'out');
CREATE TYPE stock_movement_source AS ENUM ('sale', 'purchase', 'manual');
CREATE TYPE payment_method AS ENUM ('cash', 'card', 'bank', 'cheque');
-- Added 'box' type
CREATE TYPE product_type AS ENUM ('simple', 'composed', 'service', 'box');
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
-- Boxes Table (Merged from delta_boxes.sql + fix_audit_boxes.sql)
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
-- Stock tables with CASCADE (from fix_deletion.sql)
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
    category_id INTEGER REFERENCES budget_categories(id) ON DELETE
    SET NULL,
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
    changed_at TIMESTAMP DEFAULT NOW()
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
CREATE INDEX idx_budgets_category ON budgets(category_id);
CREATE INDEX idx_budgets_period ON budgets(start_date, end_date);
CREATE INDEX idx_expenses_category ON expenses(category_id);
CREATE INDEX idx_expenses_budget ON expenses(budget_id);
CREATE INDEX idx_expenses_date ON expenses(date);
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
CREATE TRIGGER trg_boxes_updated BEFORE
UPDATE ON boxes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_quotes_updated BEFORE
UPDATE ON quotes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_sales_dn_updated BEFORE
UPDATE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_sales_inv_updated BEFORE
UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_budget_categories_updated BEFORE
UPDATE ON budget_categories FOR EACH ROW EXECUTE FUNCTION update_timestamp();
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
CREATE TRIGGER trg_boxes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION audit_changes();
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
-- C. BOX SYNC LOGIC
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
    -- Is a box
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
-- Note: We do NOT insert into product_components because it is type 'box', not 'composed' (logic shift)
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
END IF;
ELSIF (TG_OP = 'DELETE') THEN
DELETE FROM products
WHERE id = OLD.box_product_id;
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_sync_box_product
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION fn_sync_box_product();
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
CREATE TRIGGER trg_sync_boxes_on_product_name_change
AFTER
UPDATE ON products FOR EACH ROW EXECUTE FUNCTION fn_sync_boxes_on_product_name_change();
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
-- Handle Simple & Box Products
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
    CASE
        -- If it is a box, virtual stock is (Simple Stock / Box Qty)
        WHEN p.product_type = 'box' THEN (
            SELECT FLOOR(COALESCE(SUM(s.qty), 0) / NULLIF(b.quantity, 0))
            FROM boxes b
                JOIN stock s ON s.product_id = b.simple_product_id
            WHERE b.box_product_id = p.id
            GROUP BY b.quantity
        ) -- If it is composed (Kit), virtual stock is min(Component Stock / Qty)
        WHEN p.product_type = 'composed' THEN (
            -- Simplified kit calculation (just sum for now or 0 if no components)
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