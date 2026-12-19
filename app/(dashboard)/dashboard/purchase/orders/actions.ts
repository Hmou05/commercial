"use server"

import { query, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateOrderParams {
  supplier_id: number
  order_id: number | string // N° Commande Fournisseur
  date?: string
  validity_days?: number
  notes?: string
  total_ht: number
  total_ttc: number
  lines: Array<{
    order_no: number
    product_id: number
    qte: number
    price: number
    [key: string]: unknown
  }>
}

export async function createOrder(params: CreateOrderParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { supplier_id, order_id, date, validity_days = 30, notes, total_ht, total_ttc, lines } = params

  try {
    const orderId = await withTransaction(async () => {
      const orderResult = await query<{ id: number }>(
        `INSERT INTO purchase_orders (
          supplier_id, order_id, date, validity_days, notes, total_ht, total_ttc, status, created_by, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', $8, NOW(), NOW())
        RETURNING id`,
        [supplier_id, order_id, date || new Date().toISOString(), validity_days, notes, total_ht, total_ttc, session.id],
      )

      const newOrderId = orderResult[0].id

      for (const line of lines) {
        await query(
          `
          INSERT INTO purchase_order_items (
            order_id, product_id, qty, price, order_no
          )
          VALUES ($1, $2, $3, $4, $5)
        `,
          [
            newOrderId,
            line.product_id,
            line.qte,
            line.price,
            line.order_no,
          ],
        )
      }
      return newOrderId
    })

    revalidatePath("/dashboard/purchase/orders")
    return { success: true, orderId }
  } catch (error) {
    console.error("Create order error:", error)
    return { success: false, error: "Failed to create order" }
  }
}

export async function updateOrder(id: number, params: CreateOrderParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { supplier_id, order_id, date, validity_days = 30, notes, total_ht, total_ttc, lines } = params

  try {
    await withTransaction(async () => {
      // Update the main order
      await query(
        `UPDATE purchase_orders
         SET supplier_id = $1, order_id = $2, date = $3, validity_days = $4, notes = $5, total_ht = $6, total_ttc = $7, updated_by = $8, updated_at = NOW()
         WHERE id = $9`,
        [supplier_id, order_id, date || new Date().toISOString(), validity_days, notes, total_ht, total_ttc, session.id, id]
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
    })

    revalidatePath("/dashboard/purchase/orders")
    revalidatePath(`/dashboard/purchase/orders/${id}`)
    return { success: true }
  } catch (error) {
    console.error("Update order error:", error)
    return { success: false, error: "Failed to update order" }
  }
}

export async function deleteOrder(id: number) {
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

// Mirrors the purchase_order_status enum ('draft' | 'ordered' | 'received').
const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ["ordered", "received"],
  ordered: ["received"],
  received: [],
}

export async function updateOrderStatus(id: number, status: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const newStatus = status.toLowerCase()
  if (!(newStatus in VALID_STATUS_TRANSITIONS)) {
    return { success: false, error: `Invalid status: ${newStatus}` }
  }

  try {
    const current = await query<{ status: string }>(`SELECT status FROM purchase_orders WHERE id = $1`, [id])
    if (current.length === 0) {
      return { success: false, error: "Order not found" }
    }

    const allowedNext = VALID_STATUS_TRANSITIONS[current[0].status] ?? []
    if (!allowedNext.includes(newStatus)) {
      return { success: false, error: `Cannot change status from ${current[0].status} to ${newStatus}` }
    }

    await query(
      `
      UPDATE purchase_orders
      SET status = $1, updated_by = $2, updated_at = NOW()
      WHERE id = $3
    `,
      [newStatus, session.id, id],
    )

    revalidatePath("/dashboard/purchase/orders")
    revalidatePath(`/dashboard/purchase/orders/${id}`)
    return { success: true }
  } catch (error) {
    console.error("Update order status error:", error)
    return { success: false, error: "Failed to update order status" }
  }
}
