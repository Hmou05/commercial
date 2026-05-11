import { query } from "@/lib/db"
import type { Product, Category, Tax, Warehouse } from "@/lib/types"
import { ProductsClient } from "./products-client"
import PageHeader from "@/components/layout/PageHeader"

async function getProducts() {
  const products = await query<Product>(`
    SELECT * FROM v_products
    ORDER BY product_type, name ASC
  `)

  // Convert image_data Buffer to base64 string for client serialization
  return products.map(product => ({
    ...product,
    image_data: product.image_data
      ? Buffer.from(product.image_data as any).toString('base64')
      : null
  }))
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
