import { query } from "@/lib/db"
import type { PurchaseInvoice } from "@/lib/types"
import { SupplierInvoicesClient } from "./invoices-client"

interface InvoiceWithDetails extends PurchaseInvoice {
  supplier_name: string
  amount_paid: number
}

async function getInvoices() {
  const invoices = await query<InvoiceWithDetails>(`
    SELECT 
      pi.*, 
      s.name as supplier_name,
      COALESCE(SUM(pp.amount), 0) as amount_paid
    FROM purchase_invoices pi
    JOIN suppliers s ON pi.supplier_id = s.id
    LEFT JOIN supplier_payments pp ON pi.id = pp.invoice_id
    GROUP BY pi.id, s.name
    ORDER BY pi.created_at DESC
  `)
  return invoices
}

export default async function SupplierInvoicesPage() {
  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Supplier Invoices</h1>
        <p className="text-muted-foreground">Manage purchase invoices and track payments</p>
      </div>
      <SupplierInvoicesClient invoices={invoices} />
    </div>
  )
}
