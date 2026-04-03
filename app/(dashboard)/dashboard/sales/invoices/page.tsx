import { query } from "@/lib/db"
import type { SalesInvoice } from "@/lib/types"
import { InvoicesClient } from "./invoices-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

async function getInvoices() {
  const invoices = await query<SalesInvoice>(`
    SELECT * FROM v_sales_invoices_detailed
    ORDER BY created_at DESC
  `)
  return invoices
}

export default async function InvoicesPage() {
  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <PageHeader title="Factures Client" description="Gérer les factures de vente et suivre les paiements" />
      <InvoicesClient invoices={invoices} />
    </div>
  )
}
