import { query } from "@/lib/db"
import type { Product, Category, Tax, Warehouse } from "@/lib/types"
import { ProductsClient } from "./products-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getProducts() {
  const products = await query<Product>(`
    SELECT * FROM v_products
    ORDER BY product_type, name ASC
  `)
  return products
}

async function getTaxes() {
  return await query<Tax>("SELECT * FROM tax ORDER BY rate")
}

async function getCategories() {
  return await query<Category>(`
    SELECT id, name 
    FROM categories 
    ORDER BY name
  `)
}

async function getWarehouses() {
  return await query<Warehouse>("SELECT id, name FROM warehouses ORDER BY name")
}

export default async function ProductsPage() {
  const session = await requirePermission("manage_products")
  const [products, taxes, categories, warehouses] = await Promise.all([
    getProducts(),
    getTaxes(),
    getCategories(),
    getWarehouses(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="Products" description="Manage your product catalog, including details, pricing, and inventory." />
      <ProductsClient
        products={products}
        taxes={taxes}
        categories={categories}
        warehouses={warehouses}
      />
    </div>
  )
}
