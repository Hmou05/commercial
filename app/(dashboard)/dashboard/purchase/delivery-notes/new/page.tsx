import { query } from "@/lib/db"
import type { Supplier, Product } from "@/lib/types"
import { SupplierDeliveryNoteForm } from "../delivery-note-form"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; warehouse_stocks: any[] }>(`
    SELECT p.*, t.rate as tax_rate,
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
      <div>
        <h1 className="text-2xl font-semibold">New Supplier Delivery Note</h1>
        <p className="text-muted-foreground">Record a new delivery from a supplier</p>
      </div>
      <SupplierDeliveryNoteForm
        suppliers={suppliers}
        products={products}
        warehouses={warehouses}
      />
    </div>
  )
}
