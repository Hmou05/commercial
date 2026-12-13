// Schema + trigger smoke test, mirroring the manual verification flows:
// fresh schema load, purchase intake (incl. kit expansion + WAC), delivery-note
// draft → validate → revert stock behavior, and both return flows.
//
// Usage: DATABASE_URL=postgresql://... node scripts/db-smoke.mjs
// Exits non-zero on the first failing assertion; safe to run repeatedly
// (it drops and recreates the public schema — use on a throwaway database!).

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL

if (!databaseUrl) {
  console.error("Set DATABASE_URL to a disposable database.")
  process.exit(2)
}

const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 })

let step = 0
function assertStep(label, condition, detail = "") {
  step++
  if (condition) {
    console.log(`ok ${step} - ${label}`)
  } else {
    console.error(`FAIL ${step} - ${label}${detail ? ` (${detail})` : ""}`)
    process.exitCode = 1
    throw new Error(`smoke test failed at step ${step}: ${label}`)
  }
}

async function main() {
  // 1. Fresh schema
  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8")
  await pool.query(schemaSql)
  console.log("ok 0 - schema.sql loads clean")

  // Base data
  await pool.query(
    `INSERT INTO products (name, product_type, buy_price_ht, buy_price_ttc, pricing, sell_price)
     VALUES ('P1', 'simple', 10, 12, 'fixed', 30), ('P2', 'simple', 5, 6, 'fixed', 15),
            ('KIT', 'composed', 16, 19.2, 'fixed', 40)`,
  )
  await pool.query(
    `INSERT INTO product_components (kit_product_id, component_product_id, quantity)
     SELECT k.id, c.id, 2 FROM products k, products c WHERE k.name = 'KIT' AND c.name = 'P2'`,
  )
  const ids = await pool.query(
    `SELECT
       (SELECT id FROM warehouses ORDER BY id LIMIT 1) AS w,
       (SELECT id FROM customers ORDER BY id LIMIT 1) AS c,
       (SELECT id FROM suppliers ORDER BY id LIMIT 1) AS s,
       (SELECT id FROM appuser ORDER BY id LIMIT 1) AS u,
       (SELECT id FROM products WHERE name = 'P1') AS p1,
       (SELECT id FROM products WHERE name = 'P2') AS p2,
       (SELECT id FROM products WHERE name = 'KIT') AS kit`,
  )
  const { w, c, s, u, p1, p2, kit } = ids.rows[0]

  // 2. Purchase intake (received at insert): 5 P1 + 2 KIT (-> +4 P2 via kit)
  const dn = await pool.query(
    `INSERT INTO purchase_delivery_notes (supplier_id, delivery_note_id, warehouse_id, date, total_ht, total_ttc, status)
     VALUES ($1, 'BL-1', $2, CURRENT_DATE, 82, 98.4, 'received') RETURNING id`,
    [s, w],
  )
  const purchaseDnId = dn.rows[0].id
  for (const [productId, qty, price] of [[p1, 5, 10], [kit, 2, 16]]) {
    await pool.query(
      `INSERT INTO purchase_delivery_note_items (delivery_note_id, product_id, qty, price, order_no)
       VALUES ($1, $2, $3, $4, $5)`,
      [purchaseDnId, productId, qty, price, productId === p1 ? 1 : 2],
    )
  }

  const stockOf = async (productId) => {
    const r = await pool.query(
      `SELECT s.qty FROM stock s WHERE s.product_id = $1 AND s.warehouse_id = $2`,
      [productId, w],
    )
    return Number(r.rows[0]?.qty ?? 0)
  }

  assertStep("purchase intake: P1 = 5", (await stockOf(p1)) === 5)
  assertStep("purchase intake: kit expansion P2 = 4", (await stockOf(p2)) === 4)
  const wac = await pool.query(`SELECT buy_price_ht FROM products WHERE id = $1`, [p1])
  assertStep("WAC of P1 recomputed to 10", Number(wac.rows[0].buy_price_ht) === 10)

  // 3. Sales DN created draft: no stock movement
  const sdn = await pool.query(
    `INSERT INTO sales_delivery_notes (customer_id, warehouse_id, date, total_ht, tva, total_ttc, status)
     VALUES ($1, $2, CURRENT_DATE, 90, 0, 90, 'draft') RETURNING id`,
    [c, w],
  )
  const salesDnId = sdn.rows[0].id
  await pool.query(
    `INSERT INTO sales_delivery_note_items (delivery_note_id, product_id, qty, price, order_no)
     VALUES ($1, $2, 3, 30, 1)`,
    [salesDnId, p1],
  )
  assertStep("draft sales DN does not move stock (P1 = 5)", (await stockOf(p1)) === 5)

  // 4. Validate → stock out 3
  await pool.query(`UPDATE sales_delivery_notes SET status = 'validated', updated_by = $2 WHERE id = $1`, [salesDnId, u])
  assertStep("validated sales DN moves stock (P1 = 2)", (await stockOf(p1)) === 2)

  // 5. Revert → stock back to 5
  await pool.query(`UPDATE sales_delivery_notes SET status = 'draft', updated_by = $2 WHERE id = $1`, [salesDnId, u])
  assertStep("reverting validation restores stock (P1 = 5)", (await stockOf(p1)) === 5)

  // 6. Purchase return: draft no stock, validate → stock out 1 P2
  const pr = await pool.query(
    `INSERT INTO purchase_returns (return_number, supplier_id, warehouse_id, return_date, reason, total_ht, total_tva, total_ttc, status)
     VALUES ((SELECT COALESCE(MAX(return_number), 0) + 1 FROM purchase_returns), $1, $2, CURRENT_DATE, 'defect', 5, 0, 5, 'draft') RETURNING id`,
    [s, w],
  )
  const purchaseRetId = pr.rows[0].id
  await pool.query(
    `INSERT INTO purchase_return_items (return_id, product_id, qty, price, total, order_no) VALUES ($1, $2, 1, 5, 5, 1)`,
    [purchaseRetId, p2],
  )
  assertStep("draft purchase return does not move stock (P2 = 4)", (await stockOf(p2)) === 4)
  await pool.query(`UPDATE purchase_returns SET status = 'validated', updated_by = $2 WHERE id = $1`, [purchaseRetId, u])
  assertStep("validated purchase return moves stock (P2 = 3)", (await stockOf(p2)) === 3)

  // 7. Sales return of a KIT: validate → +2 P2 via kit expansion
  const sr = await pool.query(
    `INSERT INTO sales_returns (return_number, customer_id, warehouse_id, return_date, reason, total_ht, total_tva, total_ttc, status)
     VALUES ((SELECT COALESCE(MAX(return_number), 0) + 1 FROM sales_returns), $1, $2, CURRENT_DATE, 'kit back', 40, 0, 40, 'draft') RETURNING id`,
    [c, w],
  )
  const salesRetId = sr.rows[0].id
  await pool.query(
    `INSERT INTO sales_return_items (return_id, product_id, qty, price, total, order_no) VALUES ($1, $2, 1, 40, 40, 1)`,
    [salesRetId, kit],
  )
  await pool.query(`UPDATE sales_returns SET status = 'validated', updated_by = $2 WHERE id = $1`, [salesRetId, u])
  assertStep("sales return of a kit expands to components (P2 = 5)", (await stockOf(p2)) === 5)

  // 8. Revert the sales return: P2 back to 3
  await pool.query(`UPDATE sales_returns SET status = 'draft', updated_by = $2 WHERE id = $1`, [salesRetId, u])
  assertStep("reverting the sales return restores stock (P2 = 3)", (await stockOf(p2)) === 3)

  // 9. Deleting the validated purchase return reverses its applied stock
  await pool.query(`DELETE FROM purchase_return_items WHERE return_id = $1`, [purchaseRetId])
  await pool.query(`DELETE FROM purchase_returns WHERE id = $1`, [purchaseRetId])
  assertStep("deleting a validated purchase return reverses stock (P2 = 4)", (await stockOf(p2)) === 4)

  // 10. Movement log contains both directions for P1
  const movements = await pool.query(
    `SELECT type, count(*) FROM stock_movements WHERE product_id = $1 GROUP BY type ORDER BY type`,
    [p1],
  )
  const dirs = Object.fromEntries(movements.rows.map((r) => [r.type, Number(r.count)]))
  assertStep("movement log has in and out for P1", (dirs.in ?? 0) >= 1 && (dirs.out ?? 0) >= 1, JSON.stringify(dirs))

  console.log("\nAll stock/document trigger assertions passed.")
}

main()
  .catch((error) => {
    if (process.exitCode === null || process.exitCode === undefined) {
      console.error("Unexpected error:", process.exitCode, error.message || error)
      process.exitCode = 1
    }
  })
  .finally(() => pool.end())
