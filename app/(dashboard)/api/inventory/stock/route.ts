import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const result = await query(`
      SELECT
        p.id as product_id,
        p.name as product_name,
        p.sell_price as unit_price,
        c.name as category_name,
        s.qty as quantity,
        p.stock_alert as reorder_point,
        w.id as warehouse_id,
        w.name as warehouse_name
      FROM stock s
      JOIN products p ON s.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN warehouses w ON s.warehouse_id = w.id
      ORDER BY p.name
    `)

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching stock:", error)
    return NextResponse.json({ error: "Failed to fetch stock" }, { status: 500 })
  }
}
