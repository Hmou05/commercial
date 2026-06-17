import { query } from "@/lib/db"
import type { Customer, Product } from "@/lib/types"
import { DeliveryNoteForm } from "../delivery-note-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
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
  return await query(`SELECT id, name FROM warehouses ORDER BY name`)
}

console.log(getWarehouses())

export default async function NewDeliveryNotePage() {
  const session = await requirePermission("manage_invoices")
  const [customers, products, warehouses] = await Promise.all([
    getCustomers(),
    getProducts(),
    getWarehouses(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="New Delivery Note" description="Create a new manual delivery note" />
      <DeliveryNoteForm
        customers={customers}
        products={products}
        warehouses={warehouses as any}
      />
    </div>
  )
}
