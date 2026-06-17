import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get low stock alerts
    const lowStockAlerts = await query(`
      SELECT
        s.product_id || '-' || s.warehouse_id as id,
        p.id as product_id,
        p.name as product_name,
        s.qty as current_quantity,
        p.stock_alert as minimum_quantity,
        w.name as warehouse_name,
        'LOW_STOCK' as alert_type,
        NOW() as alert_time
      FROM stock s
      JOIN products p ON s.product_id = p.id
      JOIN warehouses w ON s.warehouse_id = w.id
      WHERE p.product_type != 'service'
        AND s.qty > 0
        AND s.qty <= p.stock_alert
      ORDER BY (s.qty - p.stock_alert) ASC
      LIMIT 20
    `)

    // Get stockout alerts
    const stockoutAlerts = await query(`
      SELECT
        s.product_id || '-' || s.warehouse_id as id,
        p.id as product_id,
        p.name as product_name,
        s.qty as current_quantity,
        p.stock_alert as minimum_quantity,
        w.name as warehouse_name,
        'STOCKOUT' as alert_type,
        NOW() as alert_time
      FROM stock s
      JOIN products p ON s.product_id = p.id
      JOIN warehouses w ON s.warehouse_id = w.id
      WHERE p.product_type != 'service'
        AND s.qty = 0
      ORDER BY s.product_id
      LIMIT 20
    `)

    // Get overstock alerts
    const overstockAlerts = await query(`
      SELECT
        s.product_id || '-' || s.warehouse_id as id,
        p.id as product_id,
        p.name as product_name,
        s.qty as current_quantity,
        p.stock_alert * 5 as recommended_max,
        w.name as warehouse_name,
        'OVERSTOCK' as alert_type,
        NOW() as alert_time
      FROM stock s
      JOIN products p ON s.product_id = p.id
      JOIN warehouses w ON s.warehouse_id = w.id
      WHERE p.product_type != 'service'
        AND s.qty > (p.stock_alert * 5)
      ORDER BY s.qty DESC
      LIMIT 20
    `)

    // Batch alerts - disabled if table doesn't exist
    const expiringAlerts: any[] = []

    const allAlerts = [...lowStockAlerts, ...stockoutAlerts, ...overstockAlerts, ...expiringAlerts].sort(
      (a: any, b: any) => {
        const typeOrder = { STOCKOUT: 0, LOW_STOCK: 1, EXPIRING_BATCH: 2, OVERSTOCK: 3 }
        return (
          (typeOrder[a.alert_type as keyof typeof typeOrder] || 999) -
          (typeOrder[b.alert_type as keyof typeof typeOrder] || 999)
        )
      },
    )

    return NextResponse.json({
      alerts: allAlerts,
      summary: {
        stockout: stockoutAlerts.length,
        lowStock: lowStockAlerts.length,
        expiring: expiringAlerts.length,
        overstock: overstockAlerts.length,
      },
    })
  } catch (error) {
    console.error("Error fetching inventory alerts:", error)
    return NextResponse.json({ error: "Failed to fetch alerts" }, { status: 500 })
  }
}
