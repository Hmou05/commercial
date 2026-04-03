import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import SupplierReturnForm from "./supplier-return-form"

async function getSuppliers() {
  const suppliers = await query<{ id: number; name: string }>(
    `SELECT id, name FROM suppliers ORDER BY name`,
  )
  return suppliers
}

async function getProducts() {
  const products = (await query<{ id: number; name: string; price_ttc: number }>(
    `SELECT id, name, buy_price_ttc FROM products ORDER BY name`,
  )) as any[]
  return products
}

export default async function NewSupplierReturnPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const [suppliers, products] = await Promise.all([getSuppliers(), getProducts()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Supplier Return</h1>
        <p className="text-muted-foreground">Create a return to supplier</p>
      </div>
      <SupplierReturnForm suppliers={suppliers} products={products} />
    </div>
  )
}
