import { query } from "@/lib/db"
import type { Product, Category, Tax } from "@/lib/types"
import { ProductsClient } from "./products-client"

async function getProducts() {
  const products = await query<Product>(`
    SELECT p.*, t.rate as tax_rate, c.name as category_name
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY p.name ASC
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

export default async function ProductsPage() {
  const [products, taxes, categories] = await Promise.all([
    getProducts(),
    getTaxes(),
    getCategories(),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Products</h1>
          <p className="text-muted-foreground">Manage your product catalog</p>
        </div>
      </div>
      <ProductsClient
        products={products}
        taxes={taxes}
        categories={categories}
      />
    </div>
  )
}
