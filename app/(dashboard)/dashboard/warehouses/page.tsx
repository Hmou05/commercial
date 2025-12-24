import { query } from "@/lib/db"
import type { Warehouse } from "@/lib/types"
import { WarehousesClient } from "./warehouses-client"

async function getWarehouses() {
  const warehouses = await query<Warehouse>(`
    SELECT w.*, u.username as created_by_name
    FROM warehouses w
    LEFT JOIN appuser u ON w.created_by = u.id
    ORDER BY w.name ASC
  `)
  return warehouses
}

export default async function WarehousesPage() {
  const warehouses = await getWarehouses()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Warehouses</h1>
          <p className="text-muted-foreground">Manage your warehouse locations</p>
        </div>
      </div>
      <WarehousesClient warehouses={warehouses} />
    </div>
  )
}
