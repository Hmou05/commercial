import { query, queryOne } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, AlertTriangle, CheckCircle, XCircle } from "lucide-react"
import { StockTable } from "./stock-table"
import { WarehouseFilter } from "./warehouse-filter"

interface StockItem {
  id: number
  product_id: string
  product_name: string
  warehouse_id: string
  warehouse_name: string
  qty: number
  stock_alert: number
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
}

export interface WarehouseOption {
  id: string
  name: string
}

interface SearchParams {
  entrepot?: string | string[]
}

async function getWarehouses(): Promise<WarehouseOption[]> {
  return query<WarehouseOption>(`SELECT id, name FROM warehouses ORDER BY name`)
}

async function getStockLevels(warehouseId: string | null) {
  const stocks = await query<StockItem>(
    `
    SELECT * FROM v_stock_details
    WHERE ($1::uuid IS NULL OR warehouse_id = $1::uuid)
    ORDER BY
      CASE
        WHEN qty = 0 THEN 1
        WHEN qty <= stock_alert THEN 2
        ELSE 3
      END,
      product_name
  `,
    [warehouseId],
  )
  return stocks
}

// Per-warehouse summary: statuses are read straight from v_stock_details so
// the cards always agree with the table below them.
async function getStockSummary(warehouseId: string | null) {
  const summary = await queryOne<{ total: number; low_stock: number; out_of_stock: number }>(
    `
    SELECT
      COUNT(DISTINCT product_id) as total,
      COUNT(*) FILTER (WHERE status = 'LOW_STOCK') as low_stock,
      COUNT(*) FILTER (WHERE status = 'OUT_OF_STOCK') as out_of_stock
    FROM v_stock_details
    WHERE ($1::uuid IS NULL OR warehouse_id = $1::uuid)
  `,
    [warehouseId],
  )

  const view = warehouseId === null

  const total = Number(summary?.total ?? 0)
  const lowStock = Number(summary?.low_stock ?? 0)
  const outOfStock = Number(summary?.out_of_stock ?? 0)
  return {
    total,
    lowStock,
    outOfStock,
    inStock: view ? total - lowStock - outOfStock : Math.max(total - lowStock - outOfStock, 0),
  }
}

export default async function InventoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { entrepot } = await searchParams
  const raw = Array.isArray(entrepot) ? entrepot[0] : entrepot
  const warehouseId = raw && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw) ? raw : null

  const [stocks, summary, warehouses] = await Promise.all([getStockLevels(warehouseId), getStockSummary(warehouseId), getWarehouses()])

  return (
    <div className="space-y-6">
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

      <div className="space-y-4">
        <div className="flex justify-end">
          <WarehouseFilter warehouses={warehouses} selected={warehouseId} />
        </div>
        <StockTable stocks={stocks} />
      </div>
    </div>
  )
}
