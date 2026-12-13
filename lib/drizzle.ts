import { drizzle } from "drizzle-orm/node-postgres"
import type { NodePgDatabase } from "drizzle-orm/node-postgres"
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
//
// The client is bound per pool instance: lib/db.ts recycles the pool after a
// long idle period, so a memoized client would keep speaking to a terminated
// pool ("Failed query: select ... from appuser ..."). getDb() rebinds the
// moment getPool() hands back a different pool.
type Db = NodePgDatabase<typeof schema>

let _boundPool: unknown = null
let _db: Db | null = null

export function getDb(): Db {
  const pool = getPool()
  if (pool !== _boundPool) {
    _boundPool = pool
    _db = drizzle({ client: pool, schema })
  }
  return _db!
}
