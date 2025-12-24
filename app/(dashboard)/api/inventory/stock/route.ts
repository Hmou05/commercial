import { NextResponse } from "next/server"
import { query } from "@/lib/db"

export async function GET() {
  try {
    const result = await query(`
      SELECT 
        p.id as product_id,
        p.name as product_name,
        p.sku,
        p.sell_price as unit_price,
        pc.name as category_name,
        COALESCE(ps.quantity, 0) as quantity,
        COALESCE(ps.reorder_point, 10) as reorder_point,
        COALESCE(ps.max_stock, 1000) as max_stock,
        w.id as warehouse_id,
        w.name as warehouse_name
      FROM products p
      LEFT JOIN categories pc ON p.category_id = pc.id
      LEFT JOIN stock ps ON p.id = ps.product_id
      LEFT JOIN warehouses w ON ps.warehouse_id = w.id
      ORDER BY p.name
    `)

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching stock:", error)
    return NextResponse.json({ error: "Failed to fetch stock" }, { status: 500 })
  }
}
