import { query } from "@/lib/db"
import { ProductCategoriesClient } from "./categories-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface ProductCategory {
  id: number
  name: string
  description: string | null
  parent_category_id: number | null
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
  const session = await requirePermission("manage_settings")
  const categories = await getCategories()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Product Categories" description="Organize your products into categories" />
      </div>
      <ProductCategoriesClient categories={categories} />
    </div>
  )
}
