// Guarded database introspection. `pnpm db:pull` runs this instead of calling
// drizzle-kit directly:
//   1. snapshot the table names currently declared in drizzle/schema.ts
//   2. regenerate it (drizzle-kit pull) against DATABASE_URL
//   3. apply the bytea fixup (scripts/fix-drizzle-bytea.mjs)
//   4. refuse and explain if regeneration LOST tables compared to before —
//      that means the introspected database is stale relative to the repo
//      (old schema), which has silently produced wrong builds in the past.
//
// Requires DATABASE_URL to point at a database built from scripts/schema.sql
// (or already upgraded with the scripts/_archive migrations).

import { spawnSync } from "node:child_process"
import fs from "node:fs"

const SCHEMA_FILE = "drizzle/schema.ts"

function declaredTables() {
  if (!fs.existsSync(SCHEMA_FILE)) return new Set()
  const source = fs.readFileSync(SCHEMA_FILE, "utf8")
  return new Set([...source.matchAll(/pgTable\(\s*"([^"]+)"/g)].map((m) => m[1]))
}

const previous = declaredTables()

const pull = spawnSync("npx", ["drizzle-kit", "pull"], { stdio: "inherit", shell: process.platform === "win32" })
if (pull.status !== 0) {
  console.error("drizzle-kit pull failed.")
  process.exit(pull.status ?? 1)
}

const fix = spawnSync("node", ["scripts/fix-drizzle-bytea.mjs"], { stdio: "inherit", shell: process.platform === "win32" })
if (fix.status !== 0) {
  console.error("bytea fixup failed.")
  process.exit(fix.status ?? 1)
}

const current = declaredTables()

const lost = [...previous].filter((t) => !current.has(t))
if (lost.length > 0) {
  console.error(`
✗ The pull LOST ${lost.length} table(s) that were previously declared:
    ${lost.join(", ")}

  The introspected database is stale relative to the repo. Bring it up to
  date first — either rebuild it from scripts/schema.sql (disposable), or
  apply the upgrade scripts in scripts/_archive/ in order:
    migration-p0-auth.sql, then migration-p1-document-flows.sql

  The regenerated file has been left in place for inspection (git diff).
`)
  process.exit(1)
}

console.log(`✓ Schema regenerated cleanly — ${current.size} tables declared.`)
