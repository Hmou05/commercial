import { Suspense } from "react"
import { query } from "@/lib/db"
import type { SalesReturn } from "@/lib/types"
import ReturnsClient from "./returns-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getReturns() {
  const returns = await query<SalesReturn>(
    `SELECT 
      sr.*,
      c.name as customer_name,
      u.username as created_by_name
    FROM sales_returns sr
    LEFT JOIN customers c ON sr.customer_id = c.id
    LEFT JOIN appuser u ON sr.created_by = u.id
    ORDER BY sr.created_at DESC`,
  )
  return returns
}

async function getCustomers() {
  const customers = await query<{ id: number; name: string }>(
    `SELECT id, name FROM customers ORDER BY name`,
  )
  return customers
}

export default async function ReturnsPage() {
  const session = await requirePermission("manage_invoices")
  const [returns, customers] = await Promise.all([getReturns(), getCustomers()])

  return (
    <div className="space-y-6">
      <PageHeader title="Customer Returns" description="Manage customer returns and credit notes" />

      <Suspense fallback={<div>Loading...</div>}>
        <ReturnsClient returns={returns} customers={customers} />
      </Suspense>
    </div>
  )
}
