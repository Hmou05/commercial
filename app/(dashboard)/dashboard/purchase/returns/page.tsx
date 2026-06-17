import { Suspense } from "react"
import { query } from "@/lib/db"
import type { PurchaseReturn } from "@/lib/types"
import SupplierReturnsClient from "./supplier-returns-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getReturns() {
  const returns = await query<PurchaseReturn>(
    `SELECT 
      pr.*,
      s.name as supplier_name,
      u.username as created_by_name
    FROM purchase_returns pr
    LEFT JOIN suppliers s ON pr.supplier_id = s.id
    LEFT JOIN appuser u ON pr.created_by = u.id
    ORDER BY pr.created_at DESC`,
  )
  return returns
}

async function getSuppliers() {
  const suppliers = await query<{ id: number; name: string }>(
    `SELECT id, name FROM suppliers ORDER BY name`,
  )
  return suppliers
}

export default async function SupplierReturnsPage() {
  const session = await requirePermission("manage_orders")
  const [returns, suppliers] = await Promise.all([getReturns(), getSuppliers()])

  return (
    <div className="space-y-6">
      <PageHeader title="Supplier Returns" description="Manage product returns to suppliers" />

      <Suspense fallback={<div>Loading...</div>}>
        <SupplierReturnsClient returns={returns} suppliers={suppliers} />
      </Suspense>
    </div>
  )
}
