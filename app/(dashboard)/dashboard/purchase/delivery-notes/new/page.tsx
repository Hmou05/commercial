import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Supplier, Product } from "@/lib/types"
import { SupplierDeliveryNoteForm } from "../delivery-note-form"
import PageHeader from "@/components/layout/PageHeader"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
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
  return await query<{ id: number; name: string }>(`SELECT id, name FROM warehouses ORDER BY name`)
}

export default async function NewSupplierDeliveryNotePage() {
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
