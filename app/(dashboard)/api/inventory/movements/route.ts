import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")
    const type = searchParams.get("type")
    const productId = searchParams.get("product")

    let sql = `
      SELECT
        sm.id,
        sm.qty as quantity,
        sm.type as movement_type,
        sm.source,
        sm.reference_id,
        sm.created_at,
        p.id as product_id,
        p.name as product_name,
        w.name as warehouse_name
      FROM stock_movements sm
      JOIN products p ON sm.product_id = p.id
      LEFT JOIN warehouses w ON sm.warehouse_id = w.id
      WHERE 1=1
    `
    const params: any[] = []
    let paramIndex = 1

    if (from) {
      sql += ` AND sm.created_at >= $${paramIndex}`
      params.push(from)
      paramIndex++
    }

    if (to) {
      sql += ` AND sm.created_at <= $${paramIndex}`
      params.push(to)
      paramIndex++
    }

    if (type && type !== "all") {
      if (type === "in") {
        sql += ` AND sm.type = 'in'`
      } else if (type === "out") {
        sql += ` AND sm.type = 'out'`
      } else {
        sql += ` AND sm.type::text = $${paramIndex}`
        params.push(type)
        paramIndex++
      }
    }

    if (productId && productId !== "all") {
      sql += ` AND sm.product_id = $${paramIndex}`
      params.push(productId)
      paramIndex++
    }

    sql += ` ORDER BY sm.created_at DESC LIMIT 500`

    const result = await query(sql, params)
    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching movements:", error)
    return NextResponse.json({ error: "Failed to fetch movements" }, { status: 500 })
  }
}
