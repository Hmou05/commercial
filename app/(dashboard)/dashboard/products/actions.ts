"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createProduct(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const tax_id = formData.get("tax_id") as string
  const category_id = formData.get("category_id") as string
  const buy_price_ht = Number.parseFloat(formData.get("buy_price_ht") as string)
  const buy_price_ttc = Number.parseFloat(formData.get("buy_price_ttc") as string)
  const pricing = formData.get("pricing") as string
  const sell_price = Number.parseFloat(formData.get("sell_price") as string)
  const stock_alert = Number.parseInt(formData.get("stock_alert") as string) || 0

  const percentage = Number.parseFloat(formData.get("percentage") as string) || -1

  // Calculate sell_price if pricing is percentage
  let finalSellPrice = sell_price
  if (pricing === "percentage" && percentage !== -1) {
    finalSellPrice = buy_price_ttc * (1 + percentage / 100)
    // Round to 2 decimal places
    finalSellPrice = Math.round(finalSellPrice * 100) / 100
  }

  try {

    await query(
      `
      INSERT INTO products (name, category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, percentage, sell_price, stock_alert, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `,
      [name, category_id === "none" ? null : category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, percentage, finalSellPrice, stock_alert, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Create product error:", error)
    return { success: false, error: "Failed to create product" }
  }
}

export async function updateProduct(id: string, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const tax_id = formData.get("tax_id") as string
  const category_id = formData.get("category_id") as string
  const buy_price_ht = Number.parseFloat(formData.get("buy_price_ht") as string)
  const buy_price_ttc = Number.parseFloat(formData.get("buy_price_ttc") as string)
  const pricing = formData.get("pricing") as string
  const sell_price = Number.parseFloat(formData.get("sell_price") as string)
  const stock_alert = Number.parseInt(formData.get("stock_alert") as string) || 0

  const percentage = Number.parseFloat(formData.get("percentage") as string) || -1

  // Calculate sell_price if pricing is percentage
  let finalSellPrice = sell_price
  if (pricing === "percentage" && percentage !== -1) {
    finalSellPrice = buy_price_ttc * (1 + percentage / 100)
    // Round to 2 decimal places
    finalSellPrice = Math.round(finalSellPrice * 100) / 100
  }

  try {

    await query(
      `
      UPDATE products 
      SET name = $1, category_id = $2, tax_id = $3, buy_price_ht = $4, buy_price_ttc = $5, pricing = $6, percentage = $7, sell_price = $8, stock_alert = $9,
          updated_by = $10, updated_at = NOW()
      WHERE id = $11
    `,
      [name, category_id === "none" ? null : category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, percentage, finalSellPrice, stock_alert, session.id, id],
    )

    return { success: true }
  } catch (error) {
    console.error("Update product error:", error)
    return { success: false, error: "Failed to update product" }
  }
}

export async function deleteProduct(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check all item tables
    const tableChecks = [
      { table: "quote_items", name: "Quote" },
      { table: "sales_delivery_note_items", name: "Delivery Note" },
      { table: "sales_invoice_items", name: "Invoice" },
      { table: "purchase_order_items", name: "Purchase Order" },
      { table: "purchase_delivery_note_items", name: "Supplier Delivery Note" },
      { table: "purchase_invoice_items", name: "Supplier Invoice" },
      { table: "sales_return_items", name: "Sales Return" },
      { table: "purchase_return_items", name: "Purchase Return" },
    ]

    for (const check of tableChecks) {
      const result = await query(
        `SELECT id FROM ${check.table} WHERE product_id = $1 LIMIT 1`,
        [id]
      )
      if (result.length > 0) {
        return {
          success: false,
          error: `This product cannot be deleted because it is used in a ${check.name}.`
        }
      }
    }

    await query(
      `
      DELETE FROM products 
      WHERE id = $1
    `,
      [id],
    )

    return { success: true }
  } catch (error) {
    console.error("Delete product error:", error)
    return { success: false, error: "Failed to delete product" }
  }
}
