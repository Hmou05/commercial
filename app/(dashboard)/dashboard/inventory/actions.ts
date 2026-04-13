"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface AdjustStockParams {
  productId: number
  warehouseId: number
  quantity: number
  reason: "in" | "out"
  source?: "manual" | "sale" | "purchase" | "return" | "initial"
}

export async function adjustStock(params: AdjustStockParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { productId, warehouseId, quantity, reason, source = "manual" } = params

  try {
    // Get current stock
    const currentStock = await queryOne<{ qty: number }>(
      `
      SELECT qty FROM stock 
      WHERE product_id = $1 AND warehouse_id = $2
    `,
      [productId, warehouseId],
    )

    const currentQty = currentStock?.qty ? Number.parseFloat(currentStock.qty.toString()) : 0
    const change = reason === "in" ? Math.abs(quantity) : -Math.abs(quantity)
    const newQty = currentQty + change

    if (newQty < 0) {
      return { success: false, error: "Insufficient stock" }
    }

    // Create stock movement
    await query(
      `
      INSERT INTO stock_movements (
        warehouse_id, product_id, qty, type, source
      )
      VALUES ($1, $2, $3, $4, $5)
    `,
      [warehouseId, productId, Math.abs(quantity), reason, source],
    )

    // Update stock
    await query(
      `
      INSERT INTO stock (product_id, warehouse_id, qty)
      VALUES ($1, $2, $3)
      ON CONFLICT (product_id, warehouse_id)
      DO UPDATE SET qty = EXCLUDED.qty
    `,
      [productId, warehouseId, newQty],
    )

    revalidatePath("/dashboard/inventory")
    revalidatePath("/dashboard/products")
    return { success: true }
  } catch (error) {
    console.error("Adjust stock error:", error)
    return { success: false, error: "Failed to adjust stock" }
  }
}

export async function initializeStock(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const productId = Number(formData.get("product_id"))
  const warehouseId = Number(formData.get("warehouse_id"))
  const quantity = Number.parseFloat(formData.get("quantity") as string)

  try {
    await query(
      `
      INSERT INTO stock (product_id, warehouse_id, qty)
      VALUES ($1, $2, $3)
      ON CONFLICT (product_id, warehouse_id)
      DO UPDATE SET qty = EXCLUDED.qty
    `,
      [productId, warehouseId, quantity],
    )

    // Record initial movement
    await query(
      `
      INSERT INTO stock_movements (warehouse_id, product_id, qty, type, source)
      VALUES ($1, $2, $3, 'in', 'initial')
    `,
      [warehouseId, productId, quantity],
    )

    revalidatePath("/dashboard/inventory")
    revalidatePath("/dashboard/products")
    return { success: true }
  } catch (error) {
    console.error("Initialize stock error:", error)
    return { success: false, error: "Failed to initialize stock" }
  }
}
