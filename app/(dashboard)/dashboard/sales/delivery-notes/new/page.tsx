import { query } from "@/lib/db"
import type { Customer, Product } from "@/lib/types"
import { DeliveryNoteCreator } from "./delivery-note-creator"
import { getAcceptedQuotes } from "../actions"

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

async function getWarehouses() {
  return await query(`SELECT id, name FROM warehouses ORDER BY name`)
}

export default async function NewDeliveryNotePage() {
  const [customers, products, warehouses, acceptedQuotes] = await Promise.all([
    getCustomers(),
    getProducts(),
    getWarehouses(),
    getAcceptedQuotes(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Delivery Note</h1>
        <p className="text-muted-foreground">Choose a source or create manually</p>
      </div>
      <DeliveryNoteCreator
        customers={customers}
        products={products}
        warehouses={warehouses as any}
        acceptedQuotes={acceptedQuotes}
      />
    </div>
  )
}
