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
  let warehouseId = formData.get("warehouse_id") as string

  if (!warehouseId) {
    const warehouse = await queryOne<{ id: number }>("SELECT id FROM warehouses LIMIT 1")
    warehouseId = warehouse?.id ? String(warehouse.id) : ""
  }
  const warehouseIdNum = warehouseId ? Number.parseInt(warehouseId, 10) : null

  // Sales return: total_ht and total_tva must be computed from items
  // total_ht = sum of (item.qty * item.price)
  // total_tva assumed 0 for now; could be derived from per-item tax rates if available
  const totalHt = items.reduce((sum: number, it: any) => sum + (Number(it.quantity) * Number(it.price)), 0)
  const totalTva = 0
  const totalTtc = totalHt + totalTva

  // Create return
  const salesReturn = await query<{ id: number }>(
    `INSERT INTO sales_returns (
      return_date, customer_id, warehouse_id, reason, total_ht, total_tva, total_ttc, status, created_by, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', $8, NOW()) RETURNING id`,
    [
      returnDate || new Date().toISOString(),
      Number.parseInt(customerId, 10),
      warehouseIdNum,
      reason,
      totalHt,
      totalTva,
      totalTtc,
      session.id,
    ],
  )

  const returnId = salesReturn[0].id

  // Create return items
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const productIdNum = Number.parseInt(String(item.product_id), 10)
    await query(
      `INSERT INTO sales_return_items (
        return_id, product_id, qty, price, total, order_no
      ) VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        returnId,
        productIdNum,
        Number(item.quantity),
        Number(item.price),
        Number(item.quantity) * Number(item.price),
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

  // CASCADE on sales_return_items handles items
  await query("DELETE FROM sales_returns WHERE id = $1", [id])

  revalidatePath("/dashboard/sales/returns")
  return { success: true }
}

export async function updateReturnStatus(id: number, status: 'draft' | 'validated' | 'cancelled') {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE sales_returns
       SET status = $1, updated_by = $2, updated_at = NOW()
       WHERE id = $3`,
      [status, session.id, id],
    )

    revalidatePath("/dashboard/sales/returns")
    revalidatePath(`/dashboard/sales/returns/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Update sales return status error:", error)
    return { success: false, error: error.message || "Failed to update return status" }
  }
}
