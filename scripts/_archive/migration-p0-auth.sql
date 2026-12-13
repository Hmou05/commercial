-- Migration P0 (authentication) — ARCHIVED 2026-12-13.
-- The schema-level parts were merged into scripts/schema.sql (pgcrypto
-- extension + legacy password/role fixes at the end of the file); for a fresh
-- install this file is NOT needed. Kept as the upgrade path for a database
-- created before 2026-12-13: run once against an EXISTING database.
--
-- What it does:
--   1. Enables pgcrypto.
--   2. Re-hashes any remaining PLAINTEXT passwords in appuser so the bcrypt
--      login path works for accounts created before hashing was wired in.
--   3. Normalizes legacy lowercase role values to the roles the application
--      gates on (ADMIN / MANAGER / SALES / WAREHOUSE).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Re-hash plaintext passwords (a bcrypt hash starts with a $ algorithm marker).
UPDATE appuser
SET password = crypt(password, gen_salt('bf', 12))
WHERE password NOT LIKE '$2%';

-- Map legacy free-text roles onto the application's role vocabulary.
UPDATE appuser SET role = 'ADMIN'     WHERE lower(role) = 'admin';
UPDATE appuser SET role = 'MANAGER'   WHERE lower(role) IN ('manager');
UPDATE appuser SET role = 'SALES'     WHERE lower(role) IN ('sale', 'sales');
UPDATE appuser SET role = 'WAREHOUSE' WHERE lower(role) IN ('warehouse', 'inventory', 'stock');
-- Anything else could not be granted by any gate; park it as SALES.
UPDATE appuser SET role = 'SALES' WHERE role NOT IN ('ADMIN', 'MANAGER', 'SALES', 'WAREHOUSE');
