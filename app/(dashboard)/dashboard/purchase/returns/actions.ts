"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne, withTransaction } from "@/lib/db"
import { getUserSession } from "@/lib/auth"

interface SupplierReturnItemInput {
  product_id: string
  quantity: number
  price: number
  tax_rate?: number | null
}

// Guard for returns whose lines were imported from delivery notes: every
// note must exist and belong to the return's supplier.
async function validateSupplierReturnSources(noteIds: string[], supplierId: string | undefined): Promise<string | null> {
  const notes = await query<{ id: string; supplier_id: string }>(
    `SELECT id, supplier_id FROM purchase_delivery_notes WHERE id = ANY($1::uuid[])`,
    [noteIds],
  )
  if (notes.length !== noteIds.length) {
    return "Un des bons de rÃ©ception sÃ©lectionnÃ©s est introuvable."
  }
  if (supplierId && notes.some((n) => n.supplier_id !== supplierId)) {
    return "Un bon de rÃ©ception ne peut Ãªtre liÃ© qu'Ã  un retour du mÃªme fournisseur."
  }
  return null
}

async function linkSupplierReturnSources(noteIds: string[], returnId: string) {
  for (const id of noteIds) {
    await query(
      `INSERT INTO document_relationships
       (parent_document_type, parent_document_id, child_document_type, child_document_id)
       VALUES ('purchase_delivery_notes', $1, 'purchase_returns', $2)`,
      [id, returnId],
    )
  }
}

// Reads delivery note lines for the supplier-return-form import dialog.
export async function getPurchaseDeliveryNoteLines(noteIds: string[]) {
  const session = await getUserSession()
  if (!session) {
    return { success: false as const, error: "Unauthorized" }
  }

  const ids = (noteIds || []).map(String).filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
  if (ids.length === 0) {
    return { success: false as const, error: "Aucun bon de rÃ©ception sÃ©lectionnÃ©" }
  }

  try {
    const notes = await query<{ id: string; supplier_id: string; warehouse_id: string | null }>(
      `SELECT id, supplier_id, warehouse_id FROM purchase_delivery_notes WHERE id = ANY($1::uuid[])`,
      [ids],
    )
    const lines = await query<{
      delivery_note_id: string
      product_id: string
      qty: number
      price: number
      order_no: number
    }>(
      `SELECT delivery_note_id, product_id, qty, price, order_no
       FROM purchase_delivery_note_items
       WHERE delivery_note_id = ANY($1::uuid[])
       ORDER BY delivery_note_id, order_no`,
      [ids],
    )

    return { success: true as const, notes, lines }
  } catch (error: any) {
    console.error("Error fetching purchase delivery note lines:", error)
    return { success: false as const, error: error.message || "Failed to fetch delivery note lines" }
  }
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
        return { success: false, error: "QuantitÃ©s et prix des articles invalides." }
      }
    }

    let warehouseId = warehouseIdRaw
    if (!warehouseId) {
      const warehouse = await queryOne<{ id: string }>("SELECT id FROM warehouses ORDER BY id LIMIT 1")
      if (!warehouse) {
        return { success: false, error: "Aucun entrepÃ´t disponible." }
      }
      warehouseId = String(warehouse.id)
    }

    // Source delivery notes (imported lines via the form dialog).
    const sourceNoteIds = (() => {
      const raw = formData.get("source_note_ids") as string | null
      if (!raw) return []
      try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed.map(String).filter((id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) : []
      } catch {
        return []
      }
    })()

    const sourceError = await validateSupplierReturnSources(sourceNoteIds, supplierId || undefined)
    if (sourceError) {
      return { success: false, error: sourceError }
    }

    const totals = computeReturnTotals(items)

    const returnId = await withTransaction(async () => {
      const purchaseReturn = await query<{ id: string }>(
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

      if (sourceNoteIds.length > 0) {
        await linkSupplierReturnSources(sourceNoteIds, newId)
      }

      return newId
    })

    for (const id of sourceNoteIds) {
      revalidatePath(`/dashboard/purchase/delivery-notes/${id}`)
    }
    revalidatePath("/dashboard/purchase/delivery-notes")
    revalidatePath("/dashboard/purchase/returns")
    return { success: true, id: returnId }
  } catch (error: any) {
    console.error("Error creating supplier return:", error)
    return { success: false, error: error.message || "Failed to create return" }
  }
}

// Applies the stock effect of a draft return (via the document-header trigger).
export async function validateSupplierReturn(id: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: string }>(
      `UPDATE purchase_returns SET status = 'validated', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'draft' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour est dÃ©jÃ  validÃ© ou introuvable." }
    }

    revalidatePath("/dashboard/purchase/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error validating supplier return:", error)
    return { success: false, error: error.message || "Failed to validate return" }
  }
}

// Reverts a validated return to draft (the header trigger reverses the stock).
export async function cancelSupplierReturnValidation(id: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: string }>(
      `UPDATE purchase_returns SET status = 'draft', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'validated' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour n'est pas validÃ©." }
    }

    revalidatePath("/dashboard/purchase/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error cancelling supplier return validation:", error)
    return { success: false, error: error.message || "Failed to cancel validation" }
  }
}

export async function updateReturnStatus(id: string, status: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  if (status === "validated") return validateSupplierReturn(id)
  if (status === "draft") return cancelSupplierReturnValidation(id)
  return { success: false, error: "Statut invalide." }
}

export async function processReturn(id: string) {
  return validateSupplierReturn(id)
}
