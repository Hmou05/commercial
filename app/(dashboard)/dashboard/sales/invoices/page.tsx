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
      COALESCE(SUM(cp.amount), 0) as amount_paid,
      (SELECT COUNT(*) FROM customer_payments WHERE invoice_id = si.id) as payment_count,
      EXISTS (
        SELECT 1 FROM document_relationships 
        WHERE child_document_id = si.id 
        AND child_document_type = 'sales_invoices'
        AND parent_document_type = 'sales_delivery_notes'
      ) as has_dn
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.id
    LEFT JOIN customer_payments cp ON si.id = cp.invoice_id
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
