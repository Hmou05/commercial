import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { ImportableOrder } from "../../delivery-note-form"
import { SupplierDeliveryNoteForm } from "../../delivery-note-form"

async function getDeliveryNote(id: number) {
    const deliveryNote = await query<any>(
        `
    SELECT 
      dn.*,
      json_agg(
        json_build_object(
          'id', dni.id,
          'product_id', dni.product_id,
          'qty', dni.qty,
          'price', dni.price,
          'total', (dni.qty * dni.price),
          'order_no', dni.order_no
        ) ORDER BY dni.order_no
      ) FILTER (WHERE dni.id IS NOT NULL) as items
    FROM purchase_delivery_notes dn
    LEFT JOIN purchase_delivery_note_items dni ON dn.id = dni.delivery_note_id
    WHERE dn.id = $1
    GROUP BY dn.id
  `,
        [id],
    )

    return deliveryNote[0] || null
}

async function getSuppliers() {
    return query("SELECT id, name FROM suppliers ORDER BY name")
}

async function getProducts() {
    return query(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate,
           COALESCE((
               SELECT json_agg(json_build_object('warehouse_id', warehouse_id, 'qty', qty))
               FROM stock WHERE product_id = p.id
           ), '[]') as warehouse_stocks
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}

async function getWarehouses() {
    return query("SELECT id, name FROM warehouses ORDER BY name")
}

async function getPurchaseOrders(): Promise<ImportableOrder[]> {
    return query<ImportableOrder>(`
    SELECT po.id, po.order_number, po.order_id, po.supplier_id, po.status, po.date, po.total_ttc, s.name as supplier_name
    FROM purchase_orders po
    JOIN suppliers s ON po.supplier_id = s.id
    ORDER BY po.created_at DESC
  `)
}

async function getSourceOrderIds(deliveryNoteId: number): Promise<number[]> {
    const rows = await query<{ id: number }>(
        `
    SELECT dr.parent_document_id as id
    FROM document_relationships dr
    WHERE dr.parent_document_type = 'purchase_orders'
      AND dr.child_document_type = 'purchase_delivery_notes'
      AND dr.child_document_id = $1
  `,
        [deliveryNoteId],
    )

    return rows.map((row) => Number(row.id))
}

export default async function EditSupplierDeliveryNotePage({ params }: { params: Promise<{ id: number }> }) {
    const { id } = await params

    const [deliveryNote, suppliers, products, warehouses, orders, sourceOrderIds] = await Promise.all([
        getDeliveryNote(id),
        getSuppliers() as Promise<any[]>,
        getProducts() as Promise<any[]>,
        getWarehouses() as Promise<any[]>,
        getPurchaseOrders(),
        getSourceOrderIds(Number(id)),
    ])

    if (!deliveryNote) {
        notFound()
    }

    return (
        <div className="space-y-6">
            <SupplierDeliveryNoteForm
                key={deliveryNote.id}
                suppliers={suppliers}
                products={products}
                warehouses={warehouses}
                initialData={deliveryNote}
                orders={orders}
                sourceOrderIds={sourceOrderIds}
            />
        </div>
    )
}
