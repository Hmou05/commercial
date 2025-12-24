import { query } from "@/lib/db"
import type { Supplier } from "@/lib/types"
import { SuppliersClient } from "./suppliers-client"

async function getSuppliers() {
  const suppliers = await query<Supplier>(`
    SELECT s.*, u.username as created_by_name
    FROM suppliers s
    LEFT JOIN appuser u ON s.created_by = u.id
    ORDER BY s.name ASC
  `)
  return suppliers
}

export default async function SuppliersPage() {
  const suppliers = await getSuppliers()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Suppliers</h1>
          <p className="text-muted-foreground">Manage your supplier database</p>
        </div>
      </div>
      <SuppliersClient suppliers={suppliers} />
    </div>
  )
}
