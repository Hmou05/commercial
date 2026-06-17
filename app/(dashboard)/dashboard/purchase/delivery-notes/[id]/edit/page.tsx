import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { SupplierDeliveryNoteForm } from "../../delivery-note-form"
import { requirePermission } from "@/lib/auth"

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
    SELECT p.*,
           COALESCE((
               SELECT json_agg(json_build_object('warehouse_id', warehouse_id, 'qty', qty))
               FROM stock WHERE product_id = p.id
           ), '[]') as warehouse_stocks
    FROM products p
    ORDER BY p.name
  `)
}

async function getWarehouses() {
    return query("SELECT id, name FROM warehouses ORDER BY name")
}

export default async function EditSupplierDeliveryNotePage({ params }: { params: Promise<{ id: number }> }) {
    const session = await requirePermission("manage_orders")
    const { id } = await params

    const [deliveryNote, suppliers, products, warehouses] = await Promise.all([
        getDeliveryNote(id),
        getSuppliers() as Promise<any[]>,
        getProducts() as Promise<any[]>,
        getWarehouses() as Promise<any[]>,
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
            />
        </div>
    )
}
