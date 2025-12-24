"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateOrderParams {
  supplier_id: string
  validity_days?: number
  notes?: string
  total_ht: number
  total_ttc: number
  lines: Array<{
    order_no: number
    product_id: string
    qte: number
    price: number
  }>
}

export async function createOrder(params: CreateOrderParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { supplier_id, validity_days = 30, notes, total_ht, total_ttc, lines } = params

  try {
    const orderResult = await query<{ id: string }>(
      `INSERT INTO purchase_orders (
        supplier_id, date, validity_days, notes, total_ht, total_ttc, status, created_by, created_at, updated_at
      )
      VALUES ($1, NOW(), $2, $3, $4, $5, 'draft', $6, NOW(), NOW())
      RETURNING id`,
      [supplier_id, validity_days, notes, total_ht, total_ttc, session.id],
    )

    const orderId = orderResult[0].id

    for (const line of lines) {
      await query(
        `
        INSERT INTO purchase_order_items (
          order_id, product_id, qty, price, order_no
        )
        VALUES ($1, $2, $3, $4, $5)
      `,
        [
          orderId,
          line.product_id,
          line.qte,
          line.price,
          line.order_no,
        ],
      )
    }

    revalidatePath("/dashboard/purchase/orders")
    return { success: true, orderId }
  } catch (error) {
    console.error("Create order error:", error)
    return { success: false, error: "Failed to create order" }
  }
}

export async function updateOrder(id: string, params: CreateOrderParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { supplier_id, validity_days = 30, notes, total_ht, total_ttc, lines } = params

  try {
    // Update the main order
    await query(
      `UPDATE purchase_orders 
       SET supplier_id = $1, validity_days = $2, notes = $3, total_ht = $4, total_ttc = $5, updated_by = $6, updated_at = NOW()
       WHERE id = $7`,
      [supplier_id, validity_days, notes, total_ht, total_ttc, session.id, id]
    )

    // Delete existing items
    await query(`DELETE FROM purchase_order_items WHERE order_id = $1`, [id])

    // Insert new items
    for (const line of lines) {
      await query(
        `
        INSERT INTO purchase_order_items (
          order_id, product_id, qty, price, order_no
        )
        VALUES ($1, $2, $3, $4, $5)
      `,
        [
          id,
          line.product_id,
          line.qte,
          line.price,
          line.order_no,
        ],
      )
    }

    revalidatePath("/dashboard/purchase/orders")
    revalidatePath(`/dashboard/purchase/orders/${id}`)
    return { success: true }
  } catch (error) {
    console.error("Update order error:", error)
    return { success: false, error: "Failed to update order" }
  }
}

export async function deleteOrder(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check if linked to a delivery note via document_relationships
    const relations = await query(
      `SELECT id FROM document_relationships 
       WHERE parent_document_id = $1 AND child_document_type = 'purchase_delivery_notes'`,
      [id]
    )

    if (relations.length > 0) {
      return {
        success: false,
        error: "This order cannot be deleted because it has a linked delivery note. Please delete the delivery note first."
      }
    }

    await query(`DELETE FROM purchase_orders WHERE id = $1`, [id])

    revalidatePath("/dashboard/purchase/orders")
    return { success: true }
  } catch (error) {
    console.error("Delete order error:", error)
    return { success: false, error: "Failed to delete order" }
  }
}

export async function updateOrderStatus(id: string, status: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `
      UPDATE purchase_orders
      SET status = $1, updated_by = $2, updated_at = NOW()
      WHERE id = $3
    `,
      [status.toLowerCase(), session.id, id],
    )

    revalidatePath("/dashboard/purchase/orders")
    revalidatePath(`/dashboard/purchase/orders/${id}`)
    return { success: true }
  } catch (error) {
    console.error("Update order status error:", error)
    return { success: false, error: "Failed to update order status" }
  }
}
