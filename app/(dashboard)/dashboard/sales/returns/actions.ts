"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne, withTransaction } from "@/lib/db"
import { getUserSession } from "@/lib/auth"

interface ReturnItemInput {
  product_id: number
  quantity: number
  price: number
  tax_rate?: number | null
}

// Recomputed server-side from the item list; the client's totals are never trusted.
function computeReturnTotals(items: ReturnItemInput[]) {
  let totalHt = 0
  let totalTtc = 0
  for (const item of items) {
    const ht = item.quantity * item.price
    const ttc = ht * (1 + (Number(item.tax_rate) || 0) / 100)
    totalHt += ht
    totalTtc += ttc
  }
  return { total_ht: totalHt, total_tva: totalTtc - totalHt, total_ttc: totalTtc }
}

async function resolveTaxRates(items: ReturnItemInput[]): Promise<void> {
  const missingTax = items.filter((i) => i.tax_rate === null || i.tax_rate === undefined)
  if (missingTax.length === 0) return
  const rates = await query<{ id: number; rate: number }>(
    `SELECT p.id, COALESCE(t.rate, 0) as rate
     FROM products p LEFT JOIN tax t ON p.tax_id = t.id
     WHERE p.id = ANY($1::int[])`,
    [missingTax.map((i) => i.product_id)],
  )
  const rateMap = new Map(rates.map((r) => [r.id, Number(r.rate)]))
  for (const item of items) {
    if (item.tax_rate === null || item.tax_rate === undefined) {
      item.tax_rate = rateMap.get(item.product_id) ?? 0
    }
  }
}

export async function createReturn(formData: FormData) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const customerId = formData.get("customer_id") as string
    const returnDate = (formData.get("return_date") as string) || new Date().toISOString()
    const reason = formData.get("reason") as string
    const items: ReturnItemInput[] = JSON.parse(formData.get("items") as string)
    const warehouseIdRaw = formData.get("warehouse_id") as string

    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, error: "La liste des articles est vide." }
    }
    for (const item of items) {
      if (
        !(Number(item.quantity) > 0) ||
        !(Number(item.price) >= 0) ||
        !Number.isFinite(Number(item.quantity)) ||
        !Number.isFinite(Number(item.price))
      ) {
        return { success: false, error: "Quantités et prix des articles invalides." }
      }
    }

    // Items without a tax rate get the product's configured tax so the stored
    // totals match what other document flows use.
    await resolveTaxRates(items)

    let warehouseId = warehouseIdRaw
    if (!warehouseId) {
      const warehouse = await queryOne<{ id: number }>("SELECT id FROM warehouses ORDER BY id LIMIT 1")
      if (!warehouse) {
        return { success: false, error: "Aucun entrepôt disponible." }
      }
      warehouseId = String(warehouse.id)
    }

    const totals = computeReturnTotals(items)

    const returnId = await withTransaction(async () => {
      const salesReturn = await query<{ id: number }>(
        `INSERT INTO sales_returns (
          return_date, customer_id, warehouse_id, reason, total_ht, total_tva, total_ttc, created_by, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING id`,
        [returnDate, customerId, warehouseId, reason, totals.total_ht, totals.total_tva, totals.total_ttc, session.id],
      )

      const newId = salesReturn[0].id

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        await query(
          `INSERT INTO sales_return_items (
            return_id, product_id, qty, price, total, order_no
          ) VALUES ($1, $2, $3, $4, $5, $6)`,
          [newId, item.product_id, item.quantity, item.price, item.quantity * item.price, i + 1],
        )
      }
      return newId
    })

    revalidatePath("/dashboard/sales/returns")
    return { success: true, id: returnId }
  } catch (error: any) {
    console.error("Error creating return:", error)
    return { success: false, error: error.message || "Failed to create return" }
  }
}

// Applies the stock effect of a draft return (via the document-header trigger).
export async function validateReturn(id: number) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: number }>(
      `UPDATE sales_returns SET status = 'validated', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'draft' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour est déjà validé ou introuvable." }
    }

    revalidatePath("/dashboard/sales/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error validating return:", error)
    return { success: false, error: error.message || "Failed to validate return" }
  }
}

// Reverts a validated return to draft. The document-header trigger reverses
// the stock movement that was applied at validation.
export async function cancelReturnValidation(id: number) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: number }>(
      `UPDATE sales_returns SET status = 'draft', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'validated' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour n'est pas validé." }
    }

    revalidatePath("/dashboard/sales/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error cancelling return validation:", error)
    return { success: false, error: error.message || "Failed to cancel validation" }
  }
}

export async function deleteReturn(id: number) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await withTransaction(async () => {
      // For a validated return, removing the items fires their per-item
      // reversal (the header row still exists); a draft return never applied
      // anything, so the delete is stock-neutral.
      await query("DELETE FROM sales_return_items WHERE return_id = $1", [id])
      await query("DELETE FROM sales_returns WHERE id = $1", [id])
    })

    revalidatePath("/dashboard/sales/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting return:", error)
    return { success: false, error: error.message || "Failed to delete return" }
  }
}
