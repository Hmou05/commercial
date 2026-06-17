import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import type { PurchaseDeliveryNote, PurchaseDeliveryNoteItem } from "@/lib/types"
import { SupplierDeliveryNoteDetail } from "./delivery-note-detail"
import { requirePermission } from "@/lib/auth"

interface DeliveryNoteWithDetails extends PurchaseDeliveryNote {
  supplier_name: string
  supplier_email?: string
  supplier_phone?: string
  products: PurchaseDeliveryNoteItem[]
  parent_document?: { type: string; id: number; number: number }
  child_documents?: Array<{ type: string; id: number; number: number }>
}

async function getDeliveryNote(id: number) {
  const deliveryNote = await query<DeliveryNoteWithDetails>(
    `
    SELECT 
      dn.*,
      s.name as supplier_name,
      s.email as supplier_email,
      s.phone as supplier_phone,
      json_agg(
        json_build_object(
          'id', dni.id,
          'product_id', dni.product_id,
          'product_name', p.name,
          'qty', dni.qty,
          'price', dni.price,
          'total', dni.total
        ) ORDER BY dni.order_no
      ) FILTER (WHERE dni.id IS NOT NULL) as items
    FROM purchase_delivery_notes dn
    JOIN suppliers s ON dn.supplier_id = s.id
    LEFT JOIN purchase_delivery_note_items dni ON dn.id = dni.delivery_note_id
    LEFT JOIN products p ON dni.product_id = p.id
    WHERE dn.id = $1
    GROUP BY dn.id, s.id
  `,
    [id],
  )

  if (deliveryNote.length === 0) return null

  const note = deliveryNote[0]

  // Get child documents (invoices) if table exists
  try {
    const childDocs = await query<{ type: string; id: number; number: number }>(
      `
      SELECT 
        child_document_type as type,
        child_document_id as id,
        (SELECT invoice_number FROM purchase_invoices WHERE id = child_document_id) as number
      FROM document_relationships
      WHERE parent_document_type = 'purchase_delivery_notes' AND parent_document_id = $1
      `,
      [id],
    )
    note.child_documents = childDocs
  } catch {
    // document_relationships table may not exist
    note.child_documents = []
  }

  return note
}

export default async function DeliveryNoteDetailPage({ params }: { params: Promise<{ id: number }> }) {
  const session = await requirePermission("manage_orders")
  const { id } = await params
  const numericId = Number(id)

  if (id === "new" || isNaN(numericId)) {
    notFound()
  }

  const deliveryNote = await getDeliveryNote(numericId.toString())

  if (!deliveryNote) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <SupplierDeliveryNoteDetail deliveryNote={deliveryNote} />
    </div>
  )
}
