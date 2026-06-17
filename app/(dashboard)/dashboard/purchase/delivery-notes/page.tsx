import { query } from "@/lib/db"
import { SupplierDeliveryNotesClient } from "./delivery-notes-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface DeliveryNoteWithDetails {
  id: number
  delivery_note_number: string
  supplier_id: number
  supplier_name: string
  total_ttc: number
  total: number
  status: string
  created_at: string
}

async function getDeliveryNotes() {
  const notes = await query<any>(`
    SELECT 
      dn.*, 
      s.name as supplier_name,
      (
        SELECT COUNT(*) 
        FROM document_relationships 
        WHERE parent_document_id = dn.id 
        AND child_document_type = 'purchase_invoices'
      ) as invoiced_count,
      (
        SELECT COUNT(*)
        FROM document_relationships dr
        JOIN purchase_invoices pi ON dr.child_document_id = pi.id
        WHERE dr.parent_document_id = dn.id
        AND dr.child_document_type = 'purchase_invoices'
        AND pi.status != 'paid'
      ) as unpaid_invoice_count
    FROM purchase_delivery_notes dn
    JOIN suppliers s ON dn.supplier_id = s.id
    ORDER BY dn.created_at DESC
  `)
  return notes
}

export default async function SupplierDeliveryNotesPage() {
  const session = await requirePermission("manage_orders")
  const deliveryNotes = await getDeliveryNotes()

  return (
    <div className="space-y-6">
      <PageHeader title="Delivery Notes" description="Manage and track purchase delivery notes." />
      <SupplierDeliveryNotesClient deliveryNotes={deliveryNotes} />
    </div>
  )
}
