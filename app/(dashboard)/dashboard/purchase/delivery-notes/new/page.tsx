import { query } from "@/lib/db"
import type { Supplier, Product } from "@/lib/types"
import { SupplierDeliveryNoteForm } from "../delivery-note-form"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT p.*, t.rate as tax_rate
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}

export default async function NewSupplierDeliveryNotePage() {
  const [suppliers, products] = await Promise.all([getSuppliers(), getProducts()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Supplier Delivery Note</h1>
        <p className="text-muted-foreground">Record a new delivery from a supplier</p>
      </div>
      <SupplierDeliveryNoteForm suppliers={suppliers} products={products} />
    </div>
  )
}
