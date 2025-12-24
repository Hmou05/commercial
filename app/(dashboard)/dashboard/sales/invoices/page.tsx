import { query } from "@/lib/db"
import type { SalesInvoice } from "@/lib/types"
import { InvoicesClient } from "./invoices-client"

interface InvoiceWithDetails extends SalesInvoice {
  customer_name: string
  amount_paid: number
}

async function getInvoices() {
  const invoices = await query<InvoiceWithDetails>(`
    SELECT 
      si.*, 
      c.name as customer_name,
      COALESCE(SUM(sp.amount), 0) as amount_paid
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.id
    LEFT JOIN customer_payments sp ON si.id = sp.invoice_id
    GROUP BY si.id, c.name
    ORDER BY si.created_at DESC
  `)
  return invoices
}

export default async function InvoicesPage() {
  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Customer Invoices</h1>
        <p className="text-muted-foreground">Manage sales invoices and track payments</p>
      </div>
      <InvoicesClient invoices={invoices} />
    </div>
  )
}
