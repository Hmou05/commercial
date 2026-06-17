import { query } from "@/lib/db"
import type { Supplier } from "@/lib/types"
import { SuppliersClient } from "./suppliers-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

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
  const session = await requirePermission("manage_suppliers")
  const suppliers = await getSuppliers()

  return (
    <div className="space-y-6">
      <PageHeader title="Suppliers" description="Manage your suppliers and their details" />
      <SuppliersClient suppliers={suppliers} />
    </div>
  )
}
