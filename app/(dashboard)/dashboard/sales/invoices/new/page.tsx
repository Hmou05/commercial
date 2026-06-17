import { query } from "@/lib/db"
import type { Customer, Product } from "@/lib/types"
import { InvoiceForm } from "../invoice-form"
import { getValidatedDeliveryNotes } from "../actions"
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
  return await query<any>(`SELECT * FROM warehouses ORDER BY name`)
}

export default async function NewInvoicePage() {
  const session = await requirePermission("manage_invoices")
  const [customers, products, validatedDeliveryNotes, warehouses] = await Promise.all([
    getCustomers(),
    getProducts(),
    getValidatedDeliveryNotes(),
    getWarehouses(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="New Invoice" description="Create a new manual invoice" />
      <InvoiceForm
        customers={customers}
        products={products}
        validatedDeliveryNotes={validatedDeliveryNotes}
        warehouses={warehouses}
      />
    </div>
  )
}
