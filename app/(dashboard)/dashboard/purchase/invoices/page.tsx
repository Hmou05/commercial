import { query } from "@/lib/db"
import type { PurchaseInvoice } from "@/lib/types"
import { SupplierInvoicesClient } from "./invoices-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface InvoiceWithDetails extends PurchaseInvoice {
  supplier_name: string
  amount_paid: number
}

async function getInvoices() {
  const invoices = await query<InvoiceWithDetails>(`
    SELECT 
      pi.*, 
      s.name as supplier_name,
      COALESCE(SUM(pp.amount), 0) as amount_paid,
      (SELECT COUNT(*) FROM supplier_payments WHERE invoice_id = pi.id) as payment_count,
      EXISTS (
        SELECT 1 FROM document_relationships 
        WHERE child_document_id = pi.id 
        AND child_document_type = 'purchase_invoices'
        AND parent_document_type = 'purchase_delivery_notes'
      ) as has_dn
    FROM purchase_invoices pi
    JOIN suppliers s ON pi.supplier_id = s.id
    LEFT JOIN supplier_payments pp ON pi.id = pp.invoice_id
    GROUP BY pi.id, s.name
    ORDER BY pi.created_at DESC
  `)
  return invoices
}

export default async function SupplierInvoicesPage() {
  const session = await requirePermission("manage_invoices")
  const invoices = await getInvoices()

  return (
    <div className="space-y-6">
      <PageHeader title="Purchase Invoices" description="Manage and track purchase invoices from suppliers." />
      <SupplierInvoicesClient invoices={invoices} />
    </div>
  )
}
