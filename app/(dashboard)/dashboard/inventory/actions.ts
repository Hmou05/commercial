"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface AdjustStockParams {
  productId: string
  warehouseId: string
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
    // Check if product is a kit (composed product)
    const product = await queryOne<{ product_type: string }>(
      `SELECT product_type FROM products WHERE id = $1`,
      [productId],
    )

    if (!product) {
      return { success: false, error: "Product not found" }
    }

    const change = reason === "in" ? Math.abs(quantity) : -Math.abs(quantity)

    // Handle composed products (kits) â€” decompose into component stock changes
    if (product.product_type === "composed") {
      const components = await query<{ component_product_id: string; quantity: number }>(
        `SELECT component_product_id, quantity FROM product_components WHERE kit_product_id = $1`,
        [productId],
      )

      if (components.length === 0) {
        return { success: false, error: "Kit has no components" }
      }

      for (const comp of components) {
        // Kit stock â†‘ â†’ components â†“ (assembling consumes components)
        // Kit stock â†“ â†’ components â†‘ (dismantling frees components)
        const compChange = -(change * Number(comp.quantity))
        const compQty = Math.abs(compChange)
        const compReason = reason === "in" ? "out" : "in"
        const compProduct = await queryOne<{ name: string }>(
          `SELECT name FROM products WHERE id = $1`,
          [comp.component_product_id],
        )
        const compName = compProduct?.name || `#${comp.component_product_id}`

        const currentStock = await queryOne<{ qty: number }>(
          `SELECT qty FROM stock WHERE product_id = $1 AND warehouse_id = $2`,
          [comp.component_product_id, warehouseId],
        )

        const currentQty = currentStock?.qty ? Number.parseFloat(currentStock.qty.toString()) : 0
        const newQty = currentQty + compChange

        if (newQty < 0) {
          return {
            success: false,
            error: `Stock insuffisant pour "${compName}" (${compQty} requis, ${currentQty} disponible)`,
          }
        }

        await query(
          `INSERT INTO stock_movements (warehouse_id, product_id, qty, type, source)
           VALUES ($1, $2, $3, $4, $5)`,
          [warehouseId, comp.component_product_id, compQty, compReason, source],
        )

        await query(
          `INSERT INTO stock (product_id, warehouse_id, qty)
           VALUES ($1, $2, $3)
           ON CONFLICT (product_id, warehouse_id)
           DO UPDATE SET qty = EXCLUDED.qty`,
          [comp.component_product_id, warehouseId, newQty],
        )
      }

      // Update kit's own stock
      const kitStock = await queryOne<{ qty: number }>(
        `SELECT qty FROM stock WHERE product_id = $1 AND warehouse_id = $2`,
        [productId, warehouseId],
      )
      const kitCurrentQty = kitStock?.qty ? Number.parseFloat(kitStock.qty.toString()) : 0
      const kitNewQty = kitCurrentQty + change

      await query(
        `INSERT INTO stock_movements (warehouse_id, product_id, qty, type, source)
         VALUES ($1, $2, $3, $4, $5)`,
        [warehouseId, productId, Math.abs(quantity), reason, source],
      )

      await query(
        `INSERT INTO stock (product_id, warehouse_id, qty)
         VALUES ($1, $2, $3)
         ON CONFLICT (product_id, warehouse_id)
         DO UPDATE SET qty = EXCLUDED.qty`,
        [productId, warehouseId, kitNewQty],
      )

      revalidatePath("/dashboard/inventory")
      revalidatePath("/dashboard/products")
      return { success: true }
    }

    // Handle simple products and services
    const currentStock = await queryOne<{ qty: number }>(
      `SELECT qty FROM stock WHERE product_id = $1 AND warehouse_id = $2`,
      [productId, warehouseId],
    )

    const currentQty = currentStock?.qty ? Number.parseFloat(currentStock.qty.toString()) : 0
    const newQty = currentQty + change

    if (newQty < 0) {
      return { success: false, error: "Insufficient stock" }
    }

    await query(
      `INSERT INTO stock_movements (warehouse_id, product_id, qty, type, source)
       VALUES ($1, $2, $3, $4, $5)`,
      [warehouseId, productId, Math.abs(quantity), reason, source],
    )

    await query(
      `INSERT INTO stock (product_id, warehouse_id, qty)
       VALUES ($1, $2, $3)
       ON CONFLICT (product_id, warehouse_id)
       DO UPDATE SET qty = EXCLUDED.qty`,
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

  const productId = String(formData.get("product_id") || "")
  const warehouseId = String(formData.get("warehouse_id") || "")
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
