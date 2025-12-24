import { query } from "@/lib/db"
import { PromotionForm } from "../promotion-form"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"

async function getProducts() {
  try {
    const products = await query(`SELECT id, name FROM products ORDER BY name`)
    return products
  } catch (error) {
    console.error("Error fetching products:", error)
    return []
  }
}

export default async function NewPromotionPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const products = await getProducts()

  return (
    <div className="max-w-2xl mx-auto">
      <PromotionForm products={products} />
    </div>
  )
}
