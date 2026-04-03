import { query } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, AlertTriangle, CheckCircle, XCircle } from "lucide-react"
import { StockTable } from "./stock-table"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

interface StockItem {
  id: number
  product_id: number
  product_name: string
  warehouse_id: number
  warehouse_name: string
  qty: number
  stock_alert: number
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
}

async function getStockLevels() {
  const stocks = await query<StockItem>(`
    SELECT * FROM v_stock_details
    ORDER BY 
      CASE 
        WHEN qty = 0 THEN 1
        WHEN qty <= stock_alert THEN 2
        ELSE 3
      END,
      product_name
  `)
  return stocks
}

async function getStockSummary() {
  const [total, lowStock, outOfStock] = await Promise.all([
    query<{ count: string }>(`
      SELECT COUNT(DISTINCT s.product_id) as count 
      FROM stock s 
      JOIN products p ON s.product_id = p.id 
    `),
    query<{ count: string }>(`
      SELECT COUNT(*) as count 
      FROM v_products 
      WHERE total_stock > 0 AND total_stock <= stock_alert
    `),
    query<{ count: string }>(`
      SELECT COUNT(*) as count 
      FROM v_products 
      WHERE total_stock = 0
    `),
  ])

  return {
    total: Number.parseInt(total[0]?.count || "0"),
    lowStock: Number.parseInt(lowStock[0]?.count || "0"),
    outOfStock: Number.parseInt(outOfStock[0]?.count || "0"),
    inStock:
      Number.parseInt(total[0]?.count || "0") -
      Number.parseInt(lowStock[0]?.count || "0") -
      Number.parseInt(outOfStock[0]?.count || "0"),
  }
}

export default async function InventoryPage() {
  const [stocks, summary] = await Promise.all([getStockLevels(), getStockSummary()])

  return (
    <div className="space-y-6">
      <PageHeader title="Inventaire" description="Surveillez les niveaux de stock dans les entrepôts" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Articles Totaux</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">En Stock</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{summary.inStock}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Stock Faible</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{summary.lowStock}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">En Rupture</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{summary.outOfStock}</div>
          </CardContent>
        </Card>
      </div>

      <StockTable stocks={stocks} />
    </div>
  )
}
