import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, it, expect } from "vitest"
import { eq, is, Table } from "drizzle-orm"
import pg from "pg"
import * as schema from "@/drizzle/schema"
import { getDb } from "@/lib/drizzle"
import bcrypt from "bcryptjs"

// Integration tests for the Drizzle layer. They run only when DATABASE_URL
// points at a disposable Postgres (the CI db-smoke job sets it there; the
// smoke-test script itself rebuilds that schema). Locally these are skipped.
const databaseUrl = process.env.DATABASE_URL
const dbDescribe = databaseUrl ? describe : describe.skip

let pool: pg.Pool | null = null

beforeAll(async () => {
  if (!databaseUrl) return
  pool = new pg.Pool({ connectionString: databaseUrl, max: 1 })
  const schemaSql = fs.readFileSync(
    path.join(__dirname, "..", "scripts", "schema.sql"),
    "utf8",
  )
  await pool.query(schemaSql)
}, 60_000)

dbDescribe("drizzle client vs schema.sql database", () => {
  it("selects every column of every table without drift", async () => {
    const db = getDb()
    const tables = Object.entries(schema).filter(
      ([, value]) => typeof value === "object" && value !== null && is(value as object, Table),
    )
    expect(tables.length).toBeGreaterThanOrEqual(40)
    for (const [name, table] of tables) {
      // A full-column select compiles against the live database: any column
      // renamed or removed in scripts/schema.sql fails right here.
      await expect((db.select().from(table as Table).limit(1) as unknown as Promise<unknown[]>), `select from ${name}`).resolves.toBeDefined()
    }
  })

  it("reads the three views too", async () => {
    const db = getDb()
    await db.select().from(schema.vProducts).limit(1)
    await db.select().from(schema.vSalesInvoicesDetailed).limit(1)
    await db.select().from(schema.vStockDetails).limit(1)
  })

  it("inserts, selects and updates appuser end to end (auth path shapes)", async () => {
    const db = getDb()
    const hash = await bcrypt.hash("integration-test-password", 10)
    await db.insert(schema.appuser).values({
      firstName: "Drizzle",
      lastName: "Smoke",
      username: "drizzle-smoke-user",
      email: "drizzle-smoke@example.com",
      password: hash,
      role: "MANAGER",
      isActive: true,
    })

    const [found] = await db
      .select({
        id: schema.appuser.id,
        username: schema.appuser.username,
        first_name: schema.appuser.firstName,
        role: schema.appuser.role,
      })
      .from(schema.appuser)
      .where(eq(schema.appuser.username, "drizzle-smoke-user"))
      .limit(1)
    expect(found?.username).toBe("drizzle-smoke-user")
    expect(found?.first_name).toBe("Drizzle")

    await db
      .update(schema.appuser)
      .set({ isActive: false })
      .where(eq(schema.appuser.id, found!.id))

    const [after] = await db
      .select({ isActive: schema.appuser.isActive })
      .from(schema.appuser)
      .where(eq(schema.appuser.id, found!.id))
    expect(after?.isActive).toBe(false)

    await db.delete(schema.appuser).where(eq(schema.appuser.id, found!.id))
  })
})
