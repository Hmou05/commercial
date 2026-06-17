import { query } from "@/lib/db"
import type { SalesInvoice } from "@/lib/types"
import { InvoicesClient } from "./invoices-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getInvoices() {
  const invoices = await query<SalesInvoice>(`
    SELECT * FROM v_sales_invoices_detailed
    ORDER BY created_at DESC
  `)
  return invoices
}

export default async function InvoicesPage() {
  const session = await requirePermission("manage_invoices")
  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <PageHeader title="Invoices" description="Manage your sales invoices" />
      <InvoicesClient invoices={invoices} />
    </div>
  )
}
