"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne, withTransaction } from "@/lib/db"
import { getUserSession } from "@/lib/auth"

interface SupplierReturnItemInput {
  product_id: number
  quantity: number
  price: number
  tax_rate?: number | null
}

function computeReturnTotals(items: SupplierReturnItemInput[]) {
  let totalHt = 0
  let totalTtc = 0
  for (const item of items) {
    const ht = item.quantity * item.price
    totalHt += ht
    totalTtc += ht
  }
  return { total_ht: totalHt, total_tva: totalTtc - totalHt, total_ttc: totalTtc }
}

export async function createSupplierReturn(formData: FormData) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const supplierId = formData.get("supplier_id") as string
    const returnDate = (formData.get("return_date") as string) || new Date().toISOString()
    const reason = formData.get("reason") as string
    const items: SupplierReturnItemInput[] = JSON.parse(formData.get("items") as string)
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
      const purchaseReturn = await query<{ id: number }>(
        `INSERT INTO purchase_returns (
          supplier_id, warehouse_id, return_date, reason, total_ht, total_tva, total_ttc, created_by, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING id`,
        [supplierId, warehouseId, returnDate, reason, totals.total_ht, totals.total_tva, totals.total_ttc, session.id],
      )

      const newId = purchaseReturn[0].id

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        await query(
          `INSERT INTO purchase_return_items (
            return_id, product_id, qty, price, total, order_no
          ) VALUES ($1, $2, $3, $4, $5, $6)`,
          [newId, item.product_id, item.quantity, item.price, item.quantity * item.price, i + 1],
        )
      }
      return newId
    })

    revalidatePath("/dashboard/purchase/returns")
    return { success: true, id: returnId }
  } catch (error: any) {
    console.error("Error creating supplier return:", error)
    return { success: false, error: error.message || "Failed to create return" }
  }
}

// Applies the stock effect of a draft return (via the document-header trigger).
export async function validateSupplierReturn(id: number) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: number }>(
      `UPDATE purchase_returns SET status = 'validated', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'draft' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour est déjà validé ou introuvable." }
    }

    revalidatePath("/dashboard/purchase/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error validating supplier return:", error)
    return { success: false, error: error.message || "Failed to validate return" }
  }
}

// Reverts a validated return to draft (the header trigger reverses the stock).
export async function cancelSupplierReturnValidation(id: number) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: number }>(
      `UPDATE purchase_returns SET status = 'draft', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'validated' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour n'est pas validé." }
    }

    revalidatePath("/dashboard/purchase/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error cancelling supplier return validation:", error)
    return { success: false, error: error.message || "Failed to cancel validation" }
  }
}

export async function updateReturnStatus(id: number, status: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  if (status === "validated") return validateSupplierReturn(id)
  if (status === "draft") return cancelSupplierReturnValidation(id)
  return { success: false, error: "Statut invalide." }
}

export async function processReturn(id: number) {
  return validateSupplierReturn(id)
}
