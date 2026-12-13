import { type NextRequest, NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { query } from "@/lib/db"
import { exportToCSV } from "@/lib/export-service"

export async function GET(request: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { type: rawType } = await params
    const type = rawType.toUpperCase()

    let data: any[] = []

    switch (type) {
      case "PRODUCTS":
        data = await query(
          `SELECT 
            p.id, p.name, c.name as category, p.buy_price_ht,
            t.rate as tax_rate, p.created_at
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN tax t ON p.tax_id = t.id`,
        )
        break

      case "CUSTOMERS":
        data = await query(
          `SELECT 
            id, name, type, phone, email, address, ice, created_at
          FROM customers`,
        )
        break

      case "SUPPLIERS":
        data = await query(
          `SELECT 
            id, name, phone, email, address, ice, created_at
          FROM suppliers`,
        )
        break

      case "INVOICES":
        data = await query(
          `SELECT 
            si.invoice_number, c.name as customer_name, si.total_ttc, si.status, si.created_at
          FROM sales_invoices si
          JOIN customers c ON si.customer_id = c.id`,
        )
        break

      case "STOCK":
        data = await query(
          `SELECT 
            p.name as product_name, w.name as warehouse_name, 
            s.qty, p.stock_alert as minimum_quantity
          FROM stock s
          JOIN products p ON s.product_id = p.id
          JOIN warehouses w ON s.warehouse_id = w.id`,
        )
        break

      default:
        return NextResponse.json({ error: "Invalid export type" }, { status: 400 })
    }

    const csv = await exportToCSV(data, `${type.toLowerCase()}-export.csv`)

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${type.toLowerCase()}-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Failed to export data" }, { status: 500 })
  }
}
