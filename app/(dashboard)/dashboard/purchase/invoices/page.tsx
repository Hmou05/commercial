import { query } from "@/lib/db"
import type { PurchaseInvoice } from "@/lib/types"
import { SupplierInvoicesClient } from "./invoices-client"
import PageHeader from "@/components/layout/PageHeader"

interface InvoiceWithDetails extends PurchaseInvoice {
  supplier_name: string
  amount_paid: number
}

async function getInvoices() {
  const invoices = await query<InvoiceWithDetails>(`
    SELECT
      pi.*,
      s.name as supplier_name,
      pi.amount_paid as amount_paid,
      (SELECT COUNT(*) FROM supplier_payment_allocations WHERE invoice_id = pi.id) as payment_count,
      EXISTS (
        SELECT 1 FROM document_relationships
        WHERE child_document_id = pi.id
        AND child_document_type = 'purchase_invoices'
        AND parent_document_type = 'purchase_delivery_notes'
      ) as has_dn
    FROM purchase_invoices pi
    JOIN suppliers s ON pi.supplier_id = s.id
    ORDER BY pi.created_at DESC
  `)
  return invoices
}

export default async function SupplierInvoicesPage() {
  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <PageHeader title="Purchase Invoices" description="Manage and track purchase invoices from suppliers." />
      <SupplierInvoicesClient invoices={invoices} />
    </div>
  )
}
