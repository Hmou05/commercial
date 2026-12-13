import { drizzle } from "drizzle-orm/node-postgres"
import * as schema from "@/drizzle/schema"
import { getPool } from "./db"

// Typed query client over the same pooled connection the raw `query()`
// helpers use. The schema is introspected (drizzle-kit pull) from the
// database that scripts/schema.sql builds, so it can never drift from the
// SQL the triggers depend on.
//
// Guidance: reach for `getDb()` in new read/verification paths and in
// single-statement CRUD where types pay off. Money flows and trigger-heavy
// writes keep using raw parameterized SQL (lib/db.ts) — same pool, same
// transaction helper.

let _db: ReturnType<typeof createClient> | null = null

function createClient() {
  return drizzle({ client: getPool(), schema })
}

export function getDb() {
  if (!_db) _db = createClient()
  return _db
}
