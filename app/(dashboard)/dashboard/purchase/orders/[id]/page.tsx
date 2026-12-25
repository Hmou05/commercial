import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { type DocType, type TemplateSpec } from "@/lib/document-templates"
import { getTemplateForType } from "@/lib/document-template-store"
import type { PurchaseOrder, PurchaseOrderItem } from "@/lib/types"
import { OrderNoteDetail } from "./order-note-detail"

interface OrderNoteWithDetails extends PurchaseOrder {
  supplier_name: string
  supplier_email?: string
  supplier_phone?: string
  supplier_address?: string
  products: PurchaseOrderItem[]
  child_documents?: Array<{ type: string; id: string; number: number }>
}

async function getOrderNote(id: string) {
  const orderNote = await query<OrderNoteWithDetails>(
    `
    SELECT 
      o.*,
      s.name as supplier_name,
      s.email as supplier_email,
      s.phone as supplier_phone,
      s.address as supplier_address,
      json_agg(
        json_build_object(
          'id', oi.id,
          'product_id', oi.product_id,
          'product_name', p.name,
          'tax_rate', COALESCE(t.rate, 0),
          'qty', oi.qty,
          'price', oi.price,
          'total', (oi.qty * oi.price)
        ) ORDER BY oi.order_no
      ) FILTER (WHERE oi.id IS NOT NULL) as products
    FROM purchase_orders o
    JOIN suppliers s ON o.supplier_id = s.id
    LEFT JOIN purchase_order_items oi ON o.id = oi.order_id
    LEFT JOIN products p ON oi.product_id = p.id
    LEFT JOIN tax t ON p.tax_id = t.id
    WHERE o.id = $1
    GROUP BY o.id, s.id
  `,
    [id],
  )

  if (orderNote.length === 0) return null

  // Get child documents (delivery notes, invoices) if table exists
  let childDocs: Array<{ type: string; id: string; number: number }> = []
  try {
    childDocs = await query<{ type: string; id: string; number: number }>(
      `
      SELECT 
        child_document_type as type,
        child_document_id as id,
        CASE 
          WHEN child_document_type = 'purchase_delivery_notes' THEN (SELECT delivery_note_number FROM purchase_delivery_notes WHERE id = child_document_id)
          WHEN child_document_type = 'purchase_invoices' THEN (SELECT invoice_number FROM purchase_invoices WHERE id = child_document_id)
        END as number
      FROM document_relationships
      WHERE parent_document_type = 'purchase_orders' AND parent_document_id = $1
      ORDER BY created_at
      `,
      [id],
    )
  } catch (error) {
    console.error("Error fetching child documents:", error)
  }

  return { ...orderNote[0], child_documents: childDocs }
}

export default async function OrderNoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
    if (id !== "new" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound()
  }

  const orderNote = await getOrderNote(id)

  if (!orderNote) {
    notFound()
  }

  const [session, templateSpec] = await Promise.all([
    getSession(),
    getTemplateForType("purchase_order" as DocType),
  ])

  return (
    <div className="space-y-6">
      <OrderNoteDetail
        orderNote={orderNote}
        templateSpec={templateSpec as TemplateSpec | null}
        preparedBy={session?.name ?? null}
      />
    </div>
  )
}
