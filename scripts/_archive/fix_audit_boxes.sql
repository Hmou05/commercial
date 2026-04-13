-- Run this to fix the existing boxes table
ALTER TABLE boxes
ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES appuser(id),
    ADD COLUMN IF NOT EXISTS updated_by INTEGER REFERENCES appuser(id);
-- Re-apply the sync triggers (already updated in delta_boxes.sql)
-- But let's make sure the audit trigger works now
DROP TRIGGER IF EXISTS trg_boxes_audit ON boxes;
CREATE TRIGGER trg_boxes_audit
AFTER
INSERT
    OR
UPDATE
    OR DELETE ON boxes FOR EACH ROW EXECUTE FUNCTION audit_changes();