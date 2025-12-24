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
  const reason = formData.get("reason") as string
  const items = JSON.parse(formData.get("items") as string)
  const total = Number.parseFloat(formData.get("total") as string)
  let warehouseId = formData.get("warehouse_id") as string

  if (!warehouseId) {
    const warehouse = await queryOne<{ id: string }>("SELECT id FROM warehouses LIMIT 1")
    warehouseId = warehouse?.id!
  }

  // Create return
  const salesReturn = await query<{ id: string }>(
    `INSERT INTO sales_returns (
      return_date, customer_id, warehouse_id, reason, total, created_by, created_at
    ) VALUES (NOW(), $1, $2, $3, $4, $5, NOW()) RETURNING id`,
    [customerId, warehouseId, reason, total, session.id],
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
