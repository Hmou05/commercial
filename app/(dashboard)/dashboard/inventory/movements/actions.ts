"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

// Get all products with stock summary
export async function getProductsWithStock() {
  const session = await getSession()
  if (!session) return []

  return await query<{
    id: string
    name: string
    category_name: string | null
    total_stock: number
    buy_price_ht: number
    buy_price_ttc: number
    sell_price: number
  }>(`
    SELECT 
      p.id,
      p.name,
      c.name as category_name,
      COALESCE(SUM(s.qty), 0) as total_stock,
      p.buy_price_ht,
      p.buy_price_ttc,
      p.sell_price
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN stock s ON p.id = s.product_id
    GROUP BY p.id, p.name, c.name, p.buy_price_ht, p.buy_price_ttc, p.sell_price
    ORDER BY p.name
  `)
}

// Get supplier movements (purchases) for a product
export async function getSupplierMovements(productId: string) {
  const session = await getSession()
  if (!session) return []

  return await query<{
    id: string
    delivery_note_id: string
    delivery_note_number: number
    supplier_id: string
    supplier_name: string
    qty: number
    price: number
    total: number
    date: string
  }>(`
    SELECT 
      pdni.id,
      pdn.id as delivery_note_id,
      pdn.delivery_note_number,
      pdn.supplier_id,
      s.name as supplier_name,
      pdni.qty,
      pdni.price,
      (pdni.qty * pdni.price) as total,
      pdn.date
    FROM purchase_delivery_note_items pdni
    JOIN purchase_delivery_notes pdn ON pdni.delivery_note_id = pdn.id
    JOIN suppliers s ON pdn.supplier_id = s.id
    WHERE pdni.product_id = $1
    ORDER BY pdn.date DESC
  `, [productId])
}

// Get customer movements (sales) for a product
export async function getCustomerMovements(productId: string) {
  const session = await getSession()
  if (!session) return []

  return await query<{
    id: string
    delivery_note_id: string
    delivery_note_number: number
    customer_id: string
    customer_name: string
    qty: number
    price: number
    total: number
    date: string
  }>(`
    SELECT 
      sdni.id,
      sdn.id as delivery_note_id,
      sdn.delivery_note_number,
      sdn.customer_id,
      c.name as customer_name,
      sdni.qty,
      sdni.price,
      (sdni.qty * sdni.price) as total,
      sdn.date
    FROM sales_delivery_note_items sdni
    JOIN sales_delivery_notes sdn ON sdni.delivery_note_id = sdn.id
    JOIN customers c ON sdn.customer_id = c.id
    WHERE sdni.product_id = $1
    ORDER BY sdn.date DESC
  `, [productId])
}
