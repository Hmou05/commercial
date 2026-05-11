import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import SupplierReturnForm from "./supplier-return-form"
import PageHeader from "@/components/layout/PageHeader"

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
      <PageHeader title="New Supplier Return" description="Create a return to supplier" />
      <SupplierReturnForm suppliers={suppliers} products={products} />
    </div>
  )
}
