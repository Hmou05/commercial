-- Migration script for Advanced Features Phase 1 and Boxes Removal
-- 1. Rename audit_logs timestamp column for consistency
ALTER TABLE audit_logs
    RENAME COLUMN changed_at TO created_at;
-- 2. Performance Indices for Dashboard & Activity Stream
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_doc_rel_parent_composite ON document_relationships(parent_document_type, parent_document_id);
CREATE INDEX IF NOT EXISTS idx_doc_rel_child_composite ON document_relationships(child_document_type, child_document_id);
-- 3. Optimization for Profitability Heatmap & Supplier Analysis
CREATE INDEX IF NOT EXISTS idx_sales_invoice_items_invoice ON sales_invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoice_items_product ON sales_invoice_items(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_delivery_note_items_product ON purchase_delivery_note_items(product_id);
-- 4. Ensure sales_invoices has required tracking columns (should already exist)
-- ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(20, 2) DEFAULT 0;
-- ALTER TABLE sales_invoices ADD COLUMN IF NOT EXISTS due_date DATE;