import { query } from "@/lib/db"
import type { Customer } from "@/lib/types"
import { CustomersClient } from "./customers-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getCustomers() {
  const customers = await query<Customer>(`
    SELECT c.*, u.username as created_by_name
    FROM customers c
    LEFT JOIN appuser u ON c.created_by = u.id
    ORDER BY c.name ASC
  `)
  return customers
}

export default async function CustomersPage() {
  const session = await requirePermission("manage_customers")
  const customers = await getCustomers()

  return (
    <div className="space-y-6">
      <PageHeader title="Customers" description="Manage your customers and their details." />
      <CustomersClient customers={customers} />
    </div>
  )
}
