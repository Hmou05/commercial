import { query } from "@/lib/db"
import type { Customer, Product } from "@/lib/types"
import { InvoiceForm } from "../invoice-form"
import { getValidatedDeliveryNotes } from "../actions"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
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
  return await query<any>(`SELECT * FROM warehouses ORDER BY name`)
}

export default async function NewInvoicePage() {
  const [customers, products, validatedDeliveryNotes, warehouses] = await Promise.all([
    getCustomers(),
    getProducts(),
    getValidatedDeliveryNotes(),
    getWarehouses(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Invoice</h1>
        <p className="text-muted-foreground">Choose a source or create manually</p>
      </div>
      <InvoiceForm
        customers={customers}
        products={products}
        validatedDeliveryNotes={validatedDeliveryNotes}
        warehouses={warehouses}
      />
    </div>
  )
}
