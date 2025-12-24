import { query } from "@/lib/db"
import { ProductCategoriesClient } from "./categories-client"

interface ProductCategory {
  id: string
  name: string
  description: string | null
  parent_category_id: string | null
  created_at: string
  product_count: number
}

async function getCategories() {
  const categories = await query<ProductCategory>(`
    SELECT 
      pc.*,
      COUNT(p.id) as product_count
    FROM Categories pc
    LEFT JOIN Products p ON pc.id = p.category_id
    GROUP BY pc.id
    ORDER BY pc.name
  `)
  return categories
}

export default async function ProductCategoriesPage() {
  const categories = await getCategories()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Product Categories</h1>
          <p className="text-muted-foreground">Organize your products into categories</p>
        </div>
      </div>
      <ProductCategoriesClient categories={categories} />
    </div>
  )
}
