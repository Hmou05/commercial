"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne } from "@/lib/db"
import { getUserSession } from "@/lib/auth"

export async function createReturn(formData: FormData) {
  const session = await getUserSession()
  if (!session) {
    throw new Error("Unauthorized")
  }

  const customerId = formData.get("customer_id") as string
  const returnDate = formData.get("return_date") as string
  const reason = formData.get("reason") as string
  const items = JSON.parse(formData.get("items") as string)
  const total = Number.parseFloat(formData.get("total") as string)
  let warehouseId = formData.get("warehouse_id") as string

  if (!warehouseId) {
    const warehouse = await queryOne<{ id: number }>("SELECT id FROM warehouses LIMIT 1")
    warehouseId = String(warehouse?.id!)
  }

  // Create return
  const salesReturn = await query<{ id: number }>(
    `INSERT INTO sales_returns (
      return_date, customer_id, warehouse_id, reason, total, created_by, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING id`,
    [returnDate || new Date().toISOString(), customerId, warehouseId, reason, total, session.id],
  )

  const returnId = salesReturn[0].id

  // Create return items
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    await query(
      `INSERT INTO sales_return_items (
        return_id, product_id, qty, price, total, order_no
      ) VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        returnId,
        item.product_id,
        item.quantity,
        item.price,
        item.quantity * item.price,
        i + 1
      ],
    )
  }

  revalidatePath("/dashboard/sales/returns")
  return returnId
}

export async function deleteReturn(id: number) {
  const session = await getUserSession()
  if (!session) {
    throw new Error("Unauthorized")
  }

  // Delete return items first (if no cascade) or just return
  // Assuming cascade or trigger handles items, but to be safe:
  await query("DELETE FROM sales_return_items WHERE return_id = $1", [id])
  await query("DELETE FROM sales_returns WHERE id = $1", [id])

  revalidatePath("/dashboard/sales/returns")
  return { success: true }
}
