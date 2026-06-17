import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import type { SalesDeliveryNote, SalesDeliveryNoteItem } from "@/lib/types"
import { CustomerDeliveryNoteDetail } from "./delivery-note-detail"
import { requirePermission } from "@/lib/auth"

interface DeliveryNoteWithDetails extends SalesDeliveryNote {
  customer_name: string
  customer_email?: string
  customer_phone?: string
  products: SalesDeliveryNoteItem[]
  parent_document?: { type: string; id: number; number: number }
  child_documents?: Array<{ type: string; id: number; number: number }>
}

async function getDeliveryNote(id: number) {
  const deliveryNote = await query<DeliveryNoteWithDetails>(
    `
    SELECT 
      dn.*,
      c.name as customer_name,
      c.email as customer_email,
      c.phone as customer_phone,
      c.address as customer_address,
      c.ice as customer_ice,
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
    FROM sales_delivery_notes dn
    JOIN customers c ON dn.customer_id = c.id
    LEFT JOIN sales_delivery_note_items dni ON dn.id = dni.delivery_note_id
    LEFT JOIN products p ON dni.product_id = p.id
    WHERE dn.id = $1
    GROUP BY dn.id, c.id
  `,
    [id],
  )

  if (deliveryNote.length === 0) return null

  const note = deliveryNote[0]

  // Get child documents (invoices) if document_relationships table exists
  try {
    const childDocs = await query<{ type: string; id: number; number: number }>(
      `
      SELECT 
        child_document_type as type,
        child_document_id as id,
        (SELECT invoice_number FROM sales_invoices WHERE id = child_document_id) as number
      FROM document_relationships
      WHERE parent_document_type = 'sales_delivery_notes' AND parent_document_id = $1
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
  const session = await requirePermission("manage_invoices")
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
      <CustomerDeliveryNoteDetail deliveryNote={deliveryNote} />
    </div>
  )
}
