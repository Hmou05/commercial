-- Partner map coordinates for the tools page route planner.
-- Backs the "Planificateur de tournées" tool: users place each pin by hand
-- on the map (no geocoding of the free-text address), so both partner tables
-- carry nullable lat/lng columns. Plain DOUBLE PRECISION, no PostGIS.
-- Idempotent: safe to run again.

ALTER TABLE customers
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE suppliers
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
