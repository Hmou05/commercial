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
    ice VARCHAR(50),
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
    ice VARCHAR(50),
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
        buy_price_ht NUMERIC(10, 2) NOT NULL,
        tax_id UUID REFERENCES tax(id) ON DELETE
    SET NULL,
        buy_price_ttc NUMERIC(10, 2) NOT NULL,
        pricing pricing_method NOT NULL,
        percentage NUMERIC(5, 2) DEFAULT -1,
        sell_price NUMERIC(10, 2) NOT NULL,
        -- If the pricing method is fixed, this is the sell price and percentage will be -1, if the pricing method is percentage, this is the 100% + percentage % times the buy price ttc
        stock_alert NUMERIC(10, 2) DEFAULT 0,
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
    qty NUMERIC(12, 3) NOT NULL DEFAULT 0,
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
    qty NUMERIC(12, 3) NOT NULL DEFAULT 0,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total NUMERIC(10, 2) NOT NULL,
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2),
    total NUMERIC(10, 2),
    order_no INTEGER NOT NULL
);
-- Invoices
CREATE TABLE IF NOT EXISTS sales_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id),
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_tva NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(12, 2) DEFAULT 0,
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    total NUMERIC(10, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Sales Returns
CREATE TABLE IF NOT EXISTS sales_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number INTEGER,
    return_date TIMESTAMP DEFAULT NOW(),
    customer_id UUID REFERENCES customers(id),
    worker_id UUID REFERENCES workers(id),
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    total NUMERIC(10, 2) NOT NULL,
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2),
    total NUMERIC(10, 2),
    order_no INTEGER NOT NULL
);
-- Supplier Invoices
CREATE TABLE IF NOT EXISTS purchase_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id),
    invoice_number INTEGER UNIQUE,
    date DATE NOT NULL,
    due_date DATE,
    notes TEXT,
    total_ht NUMERIC NOT NULL,
    total_ttc NUMERIC NOT NULL,
    amount_paid NUMERIC(12, 2) DEFAULT 0,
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    total NUMERIC(10, 2) NOT NULL,
    order_no INTEGER NOT NULL
);
-- Purchase Returns
CREATE TABLE IF NOT EXISTS purchase_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number INTEGER,
    return_date TIMESTAMP DEFAULT NOW(),
    supplier_id UUID REFERENCES suppliers(id),
    worker_id UUID REFERENCES workers(id),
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
    qty NUMERIC(12, 3) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    total NUMERIC(10, 2) NOT NULL,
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
-- ============================================
-- 14. FUNCTIONS: STOCK MANAGEMENT
-- ============================================
CREATE OR REPLACE FUNCTION increase_stock() RETURNS TRIGGER AS $$ BEGIN
UPDATE stock
SET qty = qty + NEW.qty
WHERE product_id = NEW.product_id
    AND warehouse_id = (
        SELECT warehouse_id
        FROM purchase_delivery_notes
        WHERE id = NEW.delivery_note_id
    );
-- Insert movement record could go here
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION decrease_stock() RETURNS TRIGGER AS $$ BEGIN
UPDATE stock
SET qty = qty - NEW.qty
WHERE product_id = NEW.product_id
    AND warehouse_id = (
        SELECT warehouse_id
        FROM sales_delivery_notes
        WHERE id = NEW.delivery_note_id
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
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
-- 15.5 Stock Triggers
-- Sales: Decrease stock when DN item inserted
CREATE TRIGGER trg_decrease_stock_on_sale
AFTER
INSERT ON sales_delivery_note_items FOR EACH ROW EXECUTE FUNCTION decrease_stock();
-- Purchases: Increase stock when DN item inserted
CREATE TRIGGER trg_increase_stock_on_purchase
AFTER
INSERT ON purchase_delivery_note_items FOR EACH ROW EXECUTE FUNCTION increase_stock();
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
-- ============================================
-- 12. INDEXES (Continued)
-- ============================================
CREATE INDEX idx_doc_rel_parent ON document_relationships(parent_document_id);
CREATE INDEX idx_doc_rel_child ON document_relationships(child_document_id);
-- ============================================
-- 13. DATA SEEDING
-- ============================================
INSERT INTO appuser (username, email, password, role)
VALUES ('admin', 'hammou@email.com', 'admin123', 'ADMIN');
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
-- End of Schema