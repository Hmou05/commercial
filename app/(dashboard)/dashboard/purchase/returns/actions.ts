"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne } from "@/lib/db"
import { getUserSession } from "@/lib/auth"

export async function createSupplierReturn(formData: FormData) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const supplierId = formData.get("supplier_id") as string
    const returnDate = formData.get("return_date") as string
    const reason = formData.get("reason") as string
    const items = JSON.parse(formData.get("items") as string)
    const total = Number.parseFloat(formData.get("total") as string)
    let warehouseId = formData.get("warehouse_id") as string

    if (!warehouseId) {
      const warehouse = await queryOne<{ id: number }>("SELECT id FROM warehouses LIMIT 1")
      warehouseId = warehouse?.id ? String(warehouse.id) : ""
    }
    const warehouseIdNum = warehouseId ? Number.parseInt(warehouseId, 10) : null

    // Compute totals from items
    const totalHt = items.reduce((sum: number, it: any) => sum + (Number(it.quantity) * Number(it.price)), 0)
    const totalTva = 0
    const totalTtc = totalHt + totalTva

    // Generate a return_id (user-supplied supplier reference, or auto)
    const returnIdText = (formData.get("return_id") as string) || `RET-${Date.now()}`

    // Create return
    const purchaseReturn = await query<{ id: number }>(
      `INSERT INTO purchase_returns (
        return_id, supplier_id, warehouse_id, return_date, reason, total_ht, total_tva, total_ttc, status, created_by, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft', $9, NOW()) RETURNING id`,
      [
        returnIdText,
        Number.parseInt(supplierId, 10),
        warehouseIdNum,
        returnDate || new Date().toISOString(),
        reason,
        totalHt,
        totalTva,
        totalTtc,
        session.id,
      ],
    )

    const returnId = purchaseReturn[0].id

    // Create return items
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const productIdNum = Number.parseInt(String(item.product_id), 10)
      await query(
        `INSERT INTO purchase_return_items (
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

    revalidatePath("/dashboard/purchase/returns")
    return { success: true, id: returnId }
  } catch (error: any) {
    console.error("Error creating supplier return:", error)
    return { success: false, error: error.message || "Failed to create return" }
  }
}

export async function updateReturnStatus(id: number, status: 'draft' | 'validated' | 'cancelled') {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE purchase_returns
       SET status = $1, updated_by = $2, updated_at = NOW()
       WHERE id = $3`,
      [status, session.id, id],
    )

    revalidatePath("/dashboard/purchase/returns")
    revalidatePath(`/dashboard/purchase/returns/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error updating return status:", error)
    return { success: false, error: error.message || "Failed to update status" }
  }
}

export async function processReturn(id: number) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE purchase_returns
       SET status = 'validated', updated_by = $1, updated_at = NOW()
       WHERE id = $2`,
      [session.id, id],
    )

    revalidatePath("/dashboard/purchase/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error processing return:", error)
    return { success: false, error: error.message || "Failed to process return" }
  }
}
