import { query } from "@/lib/db"
import type { Warehouse } from "@/lib/types"
import { WarehousesClient } from "./warehouses-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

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
      <PageHeader title="Warehouses" description="Manage your warehouse locations" />
      <WarehousesClient warehouses={warehouses} />
    </div>
  )
}
