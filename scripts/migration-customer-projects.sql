-- Migration: customer projects + document links (December 2026)
-- Mirrors the customer_projects table, the project_id columns on the three
-- sales document tables, their indexes and the check_document_project()
-- consistency triggers. Written against scripts/schema.sql; run on the live
-- database with:
--   docker exec -i Commercial psql -U postgres -d commercial_db -v ON_ERROR_STOP=1 -f - \
--     < scripts/migration-customer-projects.sql

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'project_status') THEN
        CREATE TYPE project_status AS ENUM ('active', 'completed', 'cancelled');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS customer_projects (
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

CREATE INDEX IF NOT EXISTS idx_customer_projects_customer ON customer_projects(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_projects_status ON customer_projects(status);

ALTER TABLE quotes ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES customer_projects(id) ON DELETE SET NULL;
ALTER TABLE sales_delivery_notes ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES customer_projects(id) ON DELETE SET NULL;
ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES customer_projects(id) ON DELETE SET NULL;

-- Project quotes are budget entries and carry a human title. Required by the
-- app when project_id is set, optional otherwise.
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS title VARCHAR(200);

CREATE INDEX IF NOT EXISTS idx_quotes_project ON quotes(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sales_delivery_notes_project ON sales_delivery_notes(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sales_invoices_project ON sales_invoices(project_id) WHERE project_id IS NOT NULL;

-- Project consistency: a document may only link to a project owned by the
-- same customer as the document itself.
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

DROP TRIGGER IF EXISTS trg_customer_projects_updated ON customer_projects;
CREATE TRIGGER trg_customer_projects_updated BEFORE
UPDATE ON customer_projects FOR EACH ROW EXECUTE FUNCTION update_timestamp();

DROP TRIGGER IF EXISTS trg_quotes_project ON quotes;
CREATE TRIGGER trg_quotes_project BEFORE
INSERT
    OR
UPDATE ON quotes FOR EACH ROW EXECUTE FUNCTION check_document_project();
DROP TRIGGER IF EXISTS trg_sales_dn_project ON sales_delivery_notes;
CREATE TRIGGER trg_sales_dn_project BEFORE
INSERT
    OR
UPDATE ON sales_delivery_notes FOR EACH ROW EXECUTE FUNCTION check_document_project();
DROP TRIGGER IF EXISTS trg_sales_inv_project ON sales_invoices;
CREATE TRIGGER trg_sales_inv_project BEFORE
INSERT
    OR
UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION check_document_project();
