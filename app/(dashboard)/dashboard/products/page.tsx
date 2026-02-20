import { query } from "@/lib/db"
import type { Product, Category, Tax, Warehouse } from "@/lib/types"
import { ProductsClient } from "./products-client"
import { getBoxes } from "./boxes/actions"
import type { Box as BoxType } from "@/lib/types"

async function getProducts() {
  const products = await query<Product>(`
    SELECT p.*, 
           b.quantity as units_per_box,
           b.simple_product_id,
           sp.sell_price as simple_product_price,
           sp.name as simple_product_name
    FROM v_products p
    LEFT JOIN boxes b ON (p.id = b.box_product_id OR p.id = b.simple_product_id)
    LEFT JOIN products sp ON b.simple_product_id = sp.id
    ORDER BY p.product_type, p.name ASC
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
  const [products, taxes, categories, warehouses, boxes] = await Promise.all([
    getProducts(),
    getTaxes(),
    getCategories(),
    getWarehouses(),
    getBoxes(),
  ])

  return (
    <div className="space-y-6">
      <ProductsClient
        products={products}
        taxes={taxes}
        categories={categories}
        warehouses={warehouses}
        boxes={boxes}
      />
    </div>
  )
}
