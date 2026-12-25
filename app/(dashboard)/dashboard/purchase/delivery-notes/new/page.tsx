import { getFocus } from "@/lib/focus-server"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Supplier, Product } from "@/lib/types"
import type { ImportableOrder } from "../delivery-note-form"
import { SupplierDeliveryNoteForm } from "../delivery-note-form"
import PageHeader from "@/components/layout/PageHeader"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getPurchaseOrders(): Promise<ImportableOrder[]> {
  return await query<ImportableOrder>(`
    SELECT po.id, po.order_number, po.order_id, po.supplier_id, po.status, po.date, po.total_ttc, s.name as supplier_name
    FROM purchase_orders po
    JOIN suppliers s ON po.supplier_id = s.id
    ORDER BY po.created_at DESC
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; warehouse_stocks: any[] }>(`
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
  return await query<{ id: string; name: string }>(`SELECT id, name FROM warehouses ORDER BY name`)
}

export default async function NewSupplierDeliveryNotePage({ searchParams }: { searchParams: Promise<{ from_order?: string }> }) {
  const { from_order } = await searchParams

  // Focus mode: the focused supplier is preselected.
  const focus = await getFocus()
  const [suppliers, products, warehouses, orders] = await Promise.all([
    getSuppliers(),
    getProducts(),
    getWarehouses(),
    getPurchaseOrders(),
  ])

  // A note started from an order (order detail "Create Delivery Note") comes
  // prefilled with that order's lines and will be linked to it on save.
  let prefill: { supplier_id: string; items: { product_id: string; qty: number; price: number; order_no: number }[] } | undefined
  const fromOrderId = from_order && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(from_order) ? from_order : null
  if (fromOrderId) {
    const [order] = await query<{ supplier_id: string }>(
      `SELECT supplier_id FROM purchase_orders WHERE id = $1`,
      [fromOrderId],
    )
    if (order) {
      const items = await query<{ product_id: string; qty: number; price: number; order_no: number }>(
        `SELECT product_id, qty, price, order_no
         FROM purchase_order_items
         WHERE order_id = $1
         ORDER BY order_no`,
        [fromOrderId],
      )
      prefill = { supplier_id: order.supplier_id, items }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="New Delivery Note" description="Create a new delivery note for incoming products." />
      <SupplierDeliveryNoteForm
        suppliers={suppliers}
        products={products}
        warehouses={warehouses}
        orders={orders}
        prefill={prefill}
        sourceOrderIds={fromOrderId ? [fromOrderId] : undefined}
        defaultSupplierId={focus?.kind === "supplier" ? focus.id : null}
      />
    </div>
  )
}
