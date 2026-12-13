-- Migration P0 (authentication) — run once against an EXISTING database.
-- New installs (fresh schema.sql) do not need this script: CREATE EXTENSION
-- is idempotent anyway, and rows are created hashed from the start.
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
