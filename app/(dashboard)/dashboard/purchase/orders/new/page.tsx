import { query } from "@/lib/db"
import type { Supplier, Product } from "@/lib/types"
import { OrderForm } from "../order-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT p.*
    FROM products p
    ORDER BY p.name
  `)
}


export default async function NewOrderPage() {
  const session = await requirePermission("manage_orders")
  const [suppliers, products] = await Promise.all([getSuppliers(), getProducts()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Purchase Order" description="Create a new purchase order to send to your suppliers." />
      <OrderForm suppliers={suppliers} products={products} />
    </div>
  )
}
