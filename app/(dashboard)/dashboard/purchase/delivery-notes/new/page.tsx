import { query } from "@/lib/db"
import type { Supplier, Product } from "@/lib/types"
import { SupplierDeliveryNoteForm } from "../delivery-note-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; warehouse_stocks: any[] }>(`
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
  return await query<{ id: number; name: string }>(`SELECT id, name FROM warehouses ORDER BY name`)
}

export default async function NewSupplierDeliveryNotePage() {
  const session = await requirePermission("manage_orders")
  const [suppliers, products, warehouses] = await Promise.all([
    getSuppliers(),
    getProducts(),
    getWarehouses(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="New Delivery Note" description="Create a new delivery note for incoming products." />
      <SupplierDeliveryNoteForm
        suppliers={suppliers}
        products={products}
        warehouses={warehouses}
      />
    </div>
  )
}
