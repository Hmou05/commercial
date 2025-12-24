import { query } from "@/lib/db"
import type { Supplier, Product } from "@/lib/types"
import { OrderForm } from "../order-form"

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


export default async function NewOrderPage() {
  const [suppliers, products] = await Promise.all([getSuppliers(), getProducts()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Purchase Order</h1>
        <p className="text-muted-foreground">Create a purchase order for a supplier</p>
      </div>
      <OrderForm suppliers={suppliers} products={products} />
    </div>
  )
}
