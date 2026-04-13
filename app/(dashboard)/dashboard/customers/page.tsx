import { query } from "@/lib/db"
import type { Customer } from "@/lib/types"
import { CustomersClient } from "./customers-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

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
  const customers = await getCustomers()

  return (
    <div className="space-y-6">
      <PageHeader title="Customers" description="Manage your customer database" />
      <CustomersClient customers={customers} />
    </div>
  )
}
