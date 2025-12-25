import { query } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, AlertTriangle, CheckCircle, XCircle } from "lucide-react"
import { StockTable } from "./stock-table"

interface StockItem {
  id: string
  product_id: string
  product_name: string
  warehouse_id: string
  warehouse_name: string
  qty: number
  stock_alert: number
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
}

async function getStockLevels() {
  const stocks = await query<StockItem>(`
    SELECT 
      s.product_id || '-' || s.warehouse_id as id,
      s.product_id,
      p.name as product_name,
      s.warehouse_id,
      w.name as warehouse_name,
      s.qty,
      p.stock_alert,
      CASE 
        WHEN s.qty = 0 THEN 'OUT_OF_STOCK'
        WHEN s.qty <= p.stock_alert THEN 'LOW_STOCK'
        ELSE 'IN_STOCK'
      END as status
    FROM stock s
    JOIN products p ON s.product_id = p.id
    JOIN warehouses w ON s.warehouse_id = w.id
    ORDER BY 
      CASE 
        WHEN s.qty = 0 THEN 1
        WHEN s.qty <= p.stock_alert THEN 2
        ELSE 3
      END,
      p.name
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
      FROM stock s 
      JOIN products p ON s.product_id = p.id 
      WHERE s.qty > 0 AND s.qty <= p.stock_alert
    `),
    query<{ count: string }>(`
      SELECT COUNT(*) as count 
      FROM stock s 
      JOIN products p ON s.product_id = p.id 
      WHERE s.qty = 0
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
      <div>
        <h1 className="text-2xl font-semibold">Inventaire</h1>
        <p className="text-muted-foreground">Surveillez les niveaux de stock dans les entrepôts</p>
      </div>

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
