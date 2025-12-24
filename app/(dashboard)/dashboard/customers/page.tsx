import { query } from "@/lib/db"
import type { Customer } from "@/lib/types"
import { CustomersClient } from "./customers-client"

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="text-muted-foreground">Manage your customer database</p>
        </div>
      </div>
      <CustomersClient customers={customers} />
    </div>
  )
}
