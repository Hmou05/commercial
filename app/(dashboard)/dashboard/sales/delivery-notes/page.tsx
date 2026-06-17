import { query } from "@/lib/db"
import { DeliveryNotesClient } from "./delivery-notes-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface DeliveryNoteWithDetails {
  id: number
  delivery_note_number: string
  customer_id: number
  customer_name: string
  total_ttc: number
  status: string
  created_at: string
}

async function getDeliveryNotes() {
  const notes = await query<any>(`
    SELECT 
      dn.*, 
      c.name as customer_name,
      (
        SELECT COUNT(*) 
        FROM document_relationships 
        WHERE parent_document_id = dn.id 
        AND child_document_type = 'sales_invoices'
      ) as invoiced_count,
      (
        SELECT COUNT(*)
        FROM document_relationships dr
        JOIN sales_invoices si ON dr.child_document_id = si.id
        WHERE dr.parent_document_id = dn.id
        AND dr.child_document_type = 'sales_invoices'
        AND si.status != 'paid'
      ) as unpaid_invoice_count
    FROM sales_delivery_notes dn
    JOIN customers c ON dn.customer_id = c.id
    ORDER BY dn.created_at DESC
  `)
  return notes
}

export default async function DeliveryNotesPage() {
  const session = await requirePermission("manage_invoices")
  const deliveryNotes = await getDeliveryNotes()

  return (
    <div className="space-y-6">
      <PageHeader title="Delivery Notes" description="Manage sales delivery notes and their related invoices" />
      <DeliveryNotesClient deliveryNotes={deliveryNotes} />
    </div>
  )
}
