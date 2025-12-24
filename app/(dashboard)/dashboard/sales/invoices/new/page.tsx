import { query } from "@/lib/db"
import type { Customer, Product } from "@/lib/types"
import { InvoiceCreator } from "./invoice-creator"
import { getValidatedDeliveryNotes } from "../actions"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT p.*, t.rate as tax_rate, COALESCE(SUM(s.qty), 0) as stock
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    LEFT JOIN stock s ON p.id = s.product_id
    GROUP BY p.id, t.rate
    ORDER BY p.name
  `)
}

export default async function NewInvoicePage() {
  const [customers, products, validatedDeliveryNotes] = await Promise.all([
    getCustomers(),
    getProducts(),
    getValidatedDeliveryNotes(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Invoice</h1>
        <p className="text-muted-foreground">Choose a source or create manually</p>
      </div>
      <InvoiceCreator
        customers={customers}
        products={products}
        validatedDeliveryNotes={validatedDeliveryNotes}
      />
    </div>
  )
}
