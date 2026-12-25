-- Active: 1778506053273@@127.0.0.1@54943@commercial_db@public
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
CREATE TYPE purchase_invoice_status AS ENUM ('draft', 'unpaid', 'paid', 'partial', 'overdue');
CREATE TYPE stock_movement_type AS ENUM ('in', 'out');
CREATE TYPE stock_movement_source AS ENUM ('sale', 'purchase', 'manual');
CREATE TYPE payment_method AS ENUM ('cash', 'card', 'bank', 'cheque', 'LCN');
CREATE TYPE cheque_status AS ENUM ('unclaimed', 'claimed', 'cancelled');
CREATE TYPE product_type AS ENUM ('simple', 'composed', 'service');
CREATE TYPE project_status AS ENUM ('active', 'completed', 'cancelled');
-- ============================================
-- 2. EXTENSIONS
-- ============================================
-- pgcrypto powers crypt()/gen_salt() in the legacy password re-hash below.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- ============================================
-- 3. SEQUENCES (Starting at 1000)
-- ============================================
CREATE SEQUENCE IF NOT EXISTS sales_quotes_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_invoices_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS sales_delivery_notes_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS customer_payments_number_seq START 1;
CREATE SEQUENCE IF NOT EXISTS supplier_payments_number_seq START 1;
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(20) NOT NULL,
    last_name VARCHAR(20) NOT NULL,
    username VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(60) NOT NULL,
    role VARCHAR(10) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Core Entities
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    type partner_type,
    balance NUMERIC(20, 2) DEFAULT 0,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    -- Map pin placed by hand in the tools page route planner (no geocoding).
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    type partner_type,
    balance NUMERIC(20, 2) DEFAULT 0,
    ice NUMERIC(15),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    -- Map pin placed by hand in the tools page route planner (no geocoding).
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Customer projects: a long-running engagement (irrigation network, fit-out…)
-- grouping the sales documents created for the same goal. A project belongs
-- to exactly one customer; the quote/DN/invoice project links carry the
-- budget-consumption chain (quote -> BL -> invoice -> payments).
CREATE TABLE customer_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status project_status NOT NULL DEFAULT 'active',
    start_date DATE,
    due_date DATE,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Inventory & Products
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE tax (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    rate DECIMAL(5, 2) NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES categories(id) ON DELETE
    SET NULL,
        name VARCHAR(200) NOT NULL,
        image_url TEXT,
        image_data BYTEA,
        product_type product_type NOT NULL DEFAULT 'simple',
        buy_price_ht NUMERIC(20, 2) NOT NULL,
        tax_id UUID REFERENCES tax(id) ON DELETE
    SET NULL,
        buy_price_ttc NUMERIC(20, 2) NOT NULL,
        pricing pricing_method NOT NULL,
        percentage NUMERIC(5, 2) DEFAULT -1,
        sell_price NUMERIC(20, 2) NOT NULL,
        stock_alert NUMERIC(20, 2) DEFAULT 0 CHECK (stock_alert >= 0),
        installation_cost NUMERIC(20, 2) DEFAULT 0,
        created_by UUID REFERENCES appuser(id),
        updated_by UUID REFERENCES appuser(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE product_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kit_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    component_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity NUMERIC(20, 3) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(kit_product_id, component_product_id)
);
CREATE TABLE warehouses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    location VARCHAR(200),
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Stock tables with CASCADE (from fix_deletion.sql)
CREATE TABLE stock (
    warehouse_id UUID REFERENCES warehouses(id),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    -- The qty >= 0 invariant is enforced by the deferred constraint trigger
    -- trg_stock_qty_check (see D. STOCK LOGIC), not by a CHECK constraint:
    -- document edits legitimately pass through transient negative quantities
    -- inside one transaction (e.g. editing a received delivery note deletes
    -- its items -- reversing their stock -- before re-inserting them), which
    -- a CHECK constraint would reject immediately.
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0,
    PRIMARY KEY (warehouse_id, product_id)
);
CREATE TABLE stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouses(id),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    qty NUMERIC(12, 3) NOT NULL,
    type stock_movement_type NOT NULL,
    source stock_movement_source NOT NULL,
    reference_id TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
-- Sales Documents (with partner versioning columns)
CREATE TABLE quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    project_id UUID REFERENCES customer_projects(id) ON DELETE SET NULL,
    -- Human name for the quote: within a project, the titled quotes are the
    -- budget entries ("Irrigation phase 1", "Pumping station"…).
    title VARCHAR(200),
    quote_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC(20, 2) NOT NULL,
    tva UUID REFERENCES tax(id),
    total_ttc NUMERIC(20, 2) NOT NULL,
    status sales_quote_status NOT NULL DEFAULT 'draft',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE quote_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID REFERENCES quotes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL DEFAULT 0,
    price NUMERIC(20, 2) NOT NULL DEFAULT 0,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE sales_delivery_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    project_id UUID REFERENCES customer_projects(id) ON DELETE SET NULL,
    warehouse_id UUID REFERENCES warehouses(id),
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC(20, 2) NOT NULL,
    tva NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    notes TEXT,
    status delivery_note_status NOT NULL DEFAULT 'draft',
    invoiced BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sales_delivery_note_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_note_id UUID REFERENCES sales_delivery_notes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);
CREATE TABLE sales_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouses(id),
    customer_id UUID REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    project_id UUID REFERENCES customer_projects(id) ON DELETE SET NULL,
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC(20, 2) NOT NULL,
    total_tva NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status invoice_status NOT NULL DEFAULT 'unpaid',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sales_invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES sales_invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE sales_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number INTEGER UNIQUE,
    return_date TIMESTAMP DEFAULT NOW(),
    customer_id UUID REFERENCES customers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id UUID REFERENCES warehouses(id),
    status delivery_note_status NOT NULL DEFAULT 'draft',
    reason TEXT,
    total_ht NUMERIC(20, 2) NOT NULL,
    total_tva NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sales_return_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_id UUID REFERENCES sales_returns(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Purchase Documents (with partner versioning columns)
CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    order_id TEXT NOT NULL,
    order_number INTEGER UNIQUE,
    date DATE NOT NULL,
    validity_days INTEGER DEFAULT 30,
    notes TEXT,
    total_ht NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    status purchase_order_status NOT NULL DEFAULT 'draft',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE purchase_delivery_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id UUID REFERENCES warehouses(id),
    delivery_note_id TEXT NOT NULL,
    delivery_note_number INTEGER UNIQUE,
    date DATE NOT NULL,
    total_ht NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    notes TEXT,
    status purchase_delivery_status NOT NULL DEFAULT 'pending',
    invoiced BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_delivery_note_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_note_id UUID REFERENCES purchase_delivery_notes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2),
    total NUMERIC(20, 2),
    order_no INTEGER NOT NULL
);
CREATE TABLE purchase_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouses(id),
    supplier_id UUID REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    invoice_id TEXT NOT NULL,
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    amount_paid NUMERIC(20, 2) DEFAULT 0,
    status purchase_invoice_status NOT NULL DEFAULT 'unpaid',
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES purchase_invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
CREATE TABLE purchase_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number INTEGER UNIQUE,
    return_date TIMESTAMP DEFAULT NOW(),
    supplier_id UUID REFERENCES suppliers(id),
    partner_name VARCHAR(200),
    partner_address TEXT,
    warehouse_id UUID REFERENCES warehouses(id),
    status delivery_note_status NOT NULL DEFAULT 'draft',
    reason TEXT,
    total_ht NUMERIC(20, 2) NOT NULL,
    total_tva NUMERIC(20, 2) NOT NULL,
    total_ttc NUMERIC(20, 2) NOT NULL,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE purchase_return_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_id UUID REFERENCES purchase_returns(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    qty NUMERIC(20, 3) NOT NULL,
    price NUMERIC(20, 2) NOT NULL,
    total NUMERIC(20, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Payments
CREATE TABLE customer_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_number INTEGER UNIQUE,
    amount NUMERIC(20, 2) NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    cheque_date DATE,
    claiming_date DATE,
    cheque_status cheque_status DEFAULT 'unclaimed',
    created_at TIMESTAMP DEFAULT NOW(),
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE customer_product_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    price NUMERIC(20, 2) NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(customer_id, product_id)
);
CREATE TABLE supplier_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_number INTEGER UNIQUE,
    amount NUMERIC(20, 2) NOT NULL,
    method payment_method NOT NULL,
    notes TEXT,
    cheque_date DATE,
    claiming_date DATE,
    cheque_status cheque_status DEFAULT 'unclaimed',
    created_at TIMESTAMP DEFAULT NOW(),
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    updated_at TIMESTAMP DEFAULT NOW()
);
-- Payment allocations: a payment can be spread over several invoices.
-- The invoice status triggers below sum these rows, not the payments.
CREATE TABLE customer_payment_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES customer_payments(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES sales_invoices(id),
    amount NUMERIC(20, 2) NOT NULL CHECK (amount > 0),
    UNIQUE (payment_id, invoice_id)
);
CREATE TABLE supplier_payment_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES supplier_payments(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES purchase_invoices(id),
    amount NUMERIC(20, 2) NOT NULL CHECK (amount > 0),
    UNIQUE (payment_id, invoice_id)
);
CREATE INDEX idx_cpa_payment ON customer_payment_allocations(payment_id);
CREATE INDEX idx_cpa_invoice ON customer_payment_allocations(invoice_id);
CREATE INDEX idx_spa_payment ON supplier_payment_allocations(payment_id);
CREATE INDEX idx_spa_invoice ON supplier_payment_allocations(invoice_id);
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Budgeting Module
CREATE TABLE workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'todo',
    -- 'todo', 'in_progress', 'review', 'done'
    priority VARCHAR(50) DEFAULT 'medium',
    position_index INTEGER DEFAULT 0,
    worker_id UUID REFERENCES workers(id) ON DELETE
    SET NULL,
        created_by UUID REFERENCES appuser(id),
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,

    year INTEGER NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    spent_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    created_by UUID REFERENCES appuser(id),
    updated_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        budget_id UUID REFERENCES budgets(id) ON DELETE
    SET NULL,
        type VARCHAR(20) DEFAULT 'one-time' CHECK (type IN ('one-time', 'monthly')),
        amount NUMERIC(20, 2) NOT NULL DEFAULT 0,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        description TEXT,
        payment_method payment_method DEFAULT 'cash',
        reference_number VARCHAR(100),
        created_by UUID REFERENCES appuser(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
);
-- Audit & Metadata
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name TEXT,
    record_id TEXT,
    operation TEXT,
    old_values JSONB,
    new_values JSONB,
    changed_by UUID REFERENCES appuser(id),
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE document_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_document_type VARCHAR(50) NOT NULL,
    parent_document_id UUID NOT NULL,
    child_document_type VARCHAR(50) NOT NULL,
    child_document_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS document_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    content_html TEXT,
    is_default BOOLEAN DEFAULT false,
    created_by UUID REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE notification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    notification_type VARCHAR(50),
    related_entity_type VARCHAR(50),
    related_entity_id TEXT,
    priority VARCHAR(20) DEFAULT 'LOW',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE notification_preference (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    notification_type VARCHAR(50),
    related_entity_type VARCHAR(50),
    related_entity_id TEXT,
    priority VARCHAR(20) DEFAULT 'LOW',
    scheduled_for TIMESTAMP NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES appuser(id) ON DELETE CASCADE,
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
CREATE INDEX idx_sales_invoices_customer_status ON sales_invoices(customer_id, status);
CREATE INDEX idx_purchase_invoices_supplier ON purchase_invoices(supplier_id);
CREATE INDEX idx_purchase_invoices_supplier_status ON purchase_invoices(supplier_id, status);
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_quotes_customer_status ON quotes(customer_id, status);
CREATE INDEX idx_sales_delivery_notes_customer_status ON sales_delivery_notes(customer_id, status);
CREATE INDEX idx_purchase_orders_supplier_status ON purchase_orders(supplier_id, status);
CREATE INDEX idx_sales_invoices_due_date ON sales_invoices(due_date);
CREATE INDEX idx_customer_projects_customer ON customer_projects(customer_id);
CREATE INDEX idx_customer_projects_status ON customer_projects(status);
CREATE INDEX idx_quotes_project ON quotes(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX idx_sales_delivery_notes_project ON sales_delivery_notes(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX idx_sales_invoices_project ON sales_invoices(project_id) WHERE project_id IS NOT NULL;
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
CREATE TRIGGER trg_customer_projects_updated BEFORE
UPDATE ON customer_projects FOR EACH ROW EXECUTE FUNCTION update_timestamp();
-- Project consistency: a document may only link to a project owned by the
-- same customer as the document itself. Fires on quotes, sales delivery
-- notes and sales invoices — the tables carrying project_id.
CREATE OR REPLACE FUNCTION check_document_project() RETURNS TRIGGER AS $$
DECLARE project_customer_id UUID;
BEGIN
    IF NEW.project_id IS NULL THEN
        RETURN NEW;
    END IF;
    SELECT customer_id INTO project_customer_id
    FROM customer_projects WHERE id = NEW.project_id;
    IF project_customer_id IS NULL THEN
        RAISE EXCEPTION 'Le projet lié est introuvable.';
    END IF;
    IF project_customer_id IS DISTINCT FROM NEW.customer_id THEN
        RAISE EXCEPTION 'Le projet sélectionné ne correspond pas au client du document.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_quotes_project BEFORE
INSERT
    OR
UPDATE ON quotes FOR EACH ROW EXECUTE FUNCTION check_document_project();
CREATE TRIGGER trg_sales_dn_project BEFORE
INSERT
    OR
UPDATE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION check_document_project();
CREATE TRIGGER trg_sales_inv_project BEFORE
INSERT
    OR
UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION check_document_project();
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
CREATE OR REPLACE FUNCTION fn_set_payment_number() RETURNS TRIGGER AS $$ BEGIN
    IF TG_TABLE_NAME = 'customer_payments' THEN
        NEW.payment_number := nextval('customer_payments_number_seq');
    ELSE
        NEW.payment_number := nextval('supplier_payments_number_seq');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_customer_payment_number BEFORE
INSERT ON customer_payments FOR EACH ROW EXECUTE FUNCTION fn_set_payment_number();
CREATE TRIGGER trg_supplier_payment_number BEFORE
INSERT ON supplier_payments FOR EACH ROW EXECUTE FUNCTION fn_set_payment_number();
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
-- Stock invariant (qty >= 0) as a commit-time constraint trigger.
-- A CHECK constraint cannot be DEFERRABLE, and per-statement enforcement
-- breaks legitimate multi-statement document edits: editing a received
-- delivery note deletes its items (each one reversing its applied stock,
-- e.g. -120) before re-inserting them (+100), which is rejected mid-way even
-- though the final quantity would be fine. Every document mutation runs
-- inside a transaction, so deferring the check to COMMIT enforces the same
-- invariant on the final state while allowing the transient dip.
-- The trigger re-fetches the row's CURRENT quantity instead of using NEW:
-- one row can be written several times per transaction, and this way every
-- queued event verifies the final committed value.
-- The RAISE text starts with "Insufficient stock" -- server actions detect
-- that marker to surface it to the user.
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
CREATE CONSTRAINT TRIGGER trg_stock_qty_check
AFTER INSERT OR UPDATE ON stock
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_check_stock_qty();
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
-- Unified Stock Sync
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
-- 7bis. STOCK ON DOCUMENT VALIDATION (headers)
-- ============================================
-- Item-row triggers (above) apply stock when an item is written to a document
-- whose status is already beyond draft. Documents created as draft get their
-- items applied (or reversed) HERE, when the header status flips.
-- Applied state per table:
--   sales_delivery_notes / sales_returns / purchase_returns -> 'validated'
--   purchase_delivery_notes -> 'received'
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
CREATE TRIGGER trg_stock_hdr_sales_dn AFTER
UPDATE OF status ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
CREATE TRIGGER trg_stock_hdr_sales_ret AFTER
UPDATE OF status ON sales_returns FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
CREATE TRIGGER trg_stock_hdr_purchase_dn AFTER
UPDATE OF status ON purchase_delivery_notes FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
CREATE TRIGGER trg_stock_hdr_purchase_ret AFTER
UPDATE OF status ON purchase_returns FOR EACH ROW EXECUTE FUNCTION fn_apply_document_stock_header();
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
        FROM customer_payment_allocations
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
-- Triggers to update invoice status based on payment allocations.
-- The same function is reused by the payment-service FIFO logic: every
-- allocation write recomputes the touched invoice's amount_paid/status.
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
CREATE TRIGGER trg_update_sales_invoice_status
AFTER
INSERT
    OR
UPDATE
    OF amount, invoice_id
    OR DELETE ON customer_payment_allocations FOR EACH ROW EXECUTE FUNCTION fn_update_sales_invoice_status();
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
CREATE TRIGGER trg_update_purchase_invoice_status
AFTER
INSERT
    OR
UPDATE
    OF amount, invoice_id
    OR DELETE ON supplier_payment_allocations FOR EACH ROW EXECUTE FUNCTION fn_update_purchase_invoice_status();
-- Overdue Auto-Marking Function (call via scheduled job)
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
-- Seeded admin account. The password hash below corresponds to the initial
-- password stored (out of git) in ADMIN_INITIAL_PASSWORD — it must be changed
-- right after the first login. No real person's name or email is seeded.
INSERT INTO appuser (
        first_name,
        last_name,
        username,
        email,
        password,
        role
    )
VALUES (
        'Admin',
        'User',
        'admin',
        'admin@example.com',
        '$2b$12$9CrXeqldUdSxYVKp8ciEwu.KgCOd/6Zi6/45g8Cjr6QAZQau22TEy',
        'ADMIN'
    );
-- ============================================
-- 10. SEED DATA
-- ============================================
-- Tax Rates
INSERT INTO tax (name, rate, created_by)
SELECT v.name, v.rate, a.id
FROM (VALUES
    ('TVA 20%', 20.00),
    ('TVA 14%', 14.00),
    ('TVA 10%', 10.00),
    ('TVA 7%', 7.00),
    ('Exonéré (0%)', 0.00)
) AS v(name, rate)
CROSS JOIN appuser a
WHERE a.username = 'admin';
-- Categories
INSERT INTO categories (name, created_by)
SELECT v.name, a.id
FROM (VALUES
    ('Tubes PVC'),
    ('Raccords'),
    ('Vannes'),
    ('Quincaillerie'),
    ('Matériaux de construction')
) AS v(name)
CROSS JOIN appuser a
WHERE a.username = 'admin';
INSERT INTO payment_methods (name)
VALUES ('Cash'),
    ('Bank Transfer'),
    ('Cheque'),
    ('Credit Card'),
    ('LCN') ON CONFLICT (name) DO NOTHING;
-- Warehouses (Entrepôts)
INSERT INTO warehouses (name, location, created_by)
SELECT v.name, v.location, a.id
FROM (VALUES
    ('Entrepôt Principal (Casa)', 'Casablanca, Zone Industrielle'),
    ('Dépôt Secondaire (Rabat)', 'Rabat, Route de Kénitra'),
    ('Magasin Central', 'Centre Ville')
) AS v(name, location)
CROSS JOIN appuser a
WHERE a.username = 'admin';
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
SELECT v.name, v.type, v.balance, v.ice::NUMERIC(15), v.phone, v.email, v.address, a.id
FROM (VALUES
    ('Client Alpha SARL', 'enterprise'::partner_type, 0.00, '123456789012345', '0600112233', 'contact@alpha.ma', 'Casablanca'),
    ('M. Ahmed Benkirane', 'person'::partner_type, 0.00, NULL, '0611223344', 'ahmed@email.com', 'Rabat'),
    ('BTP Construction SA', 'enterprise'::partner_type, 5000.00, '987654321098765', '0522334455', 'achats@btp.ma', 'Tanger')
) AS v(name, type, balance, ice, phone, email, address)
CROSS JOIN appuser a
WHERE a.username = 'admin';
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
SELECT v.name, v.type, v.balance, v.ice::NUMERIC(15), v.phone, v.email, v.address, a.id
FROM (VALUES
    ('Fournisseur Industriel Maroc', 'enterprise'::partner_type, 0.00, '111222333444555', '0522111111', 'commercial@fim.ma', 'Casablanca'),
    ('Plastique & Raccords S.A', 'enterprise'::partner_type, 0.00, '555444333222111', '0522222222', 'ventes@plastique.ma', 'Mohammedia')
) AS v(name, type, balance, ice, phone, email, address)
CROSS JOIN appuser a
WHERE a.username = 'admin'
;
-- ============================================
-- 11. LEGACY DATA FIXES (merged from archived migrations)
-- ============================================
-- Merged from scripts/_archive/migration-p0-auth.sql. On a fresh install these
-- statements are no-ops (the seed above is already bcrypt + ADMIN); they exist
-- so this file stays the single source of truth. For an EXISTING database that
-- predates these fixes, the archived scripts remain the upgrade path.
-- Re-hash plaintext passwords (bcrypt hashes start with a $ algorithm marker).
UPDATE appuser
SET password = crypt(password, gen_salt('bf', 12))
WHERE password NOT LIKE '$2%';
-- Map legacy free-text roles onto the application's role vocabulary.
UPDATE appuser SET role = 'ADMIN'     WHERE lower(role) = 'admin';
UPDATE appuser SET role = 'MANAGER'   WHERE lower(role) IN ('manager');
UPDATE appuser SET role = 'SALES'     WHERE lower(role) IN ('sale', 'sales');
UPDATE appuser SET role = 'WAREHOUSE' WHERE lower(role) IN ('warehouse', 'inventory', 'stock');
UPDATE appuser SET role = 'SALES' WHERE role NOT IN ('ADMIN', 'MANAGER', 'SALES', 'WAREHOUSE');