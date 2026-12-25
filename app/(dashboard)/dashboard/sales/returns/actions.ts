"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne, withTransaction } from "@/lib/db"
import { getUserSession } from "@/lib/auth"

interface ReturnItemInput {
  product_id: string
  quantity: number
  price: number
  tax_rate?: number | null
}

// Shared guard for returns whose lines were imported from source documents:
// every document must exist and belong to the return's customer.
async function validateSalesReturnSources(noteIds: string[], invoiceIds: string[], customerId: string | undefined): Promise<string | null> {
  if (noteIds.length > 0) {
    const notes = await query<{ id: string; customer_id: string }>(
      `SELECT id, customer_id FROM sales_delivery_notes WHERE id = ANY($1::uuid[])`,
      [noteIds],
    )
    if (notes.length !== noteIds.length) {
      return "Un des bons de livraison sÃ©lectionnÃ©s est introuvable."
    }
    if (customerId && notes.some((n) => n.customer_id !== customerId)) {
      return "Un bon de livraison ne peut Ãªtre liÃ© qu'Ã  un retour du mÃªme client."
    }
  }
  if (invoiceIds.length > 0) {
    const invoices = await query<{ id: string; customer_id: string }>(
      `SELECT id, customer_id FROM sales_invoices WHERE id = ANY($1::uuid[])`,
      [invoiceIds],
    )
    if (invoices.length !== invoiceIds.length) {
      return "Une des factures sÃ©lectionnÃ©es est introuvable."
    }
    if (customerId && invoices.some((i) => i.customer_id !== customerId)) {
      return "Une facture ne peut Ãªtre liÃ©e qu'Ã  un retour du mÃªme client."
    }
  }
  return null
}

async function linkSalesReturnSources(noteIds: string[], invoiceIds: string[], returnId: string) {
  for (const id of noteIds) {
    await query(
      `INSERT INTO document_relationships
       (parent_document_type, parent_document_id, child_document_type, child_document_id)
       VALUES ('sales_delivery_notes', $1, 'sales_returns', $2)`,
      [id, returnId],
    )
  }
  for (const id of invoiceIds) {
    await query(
      `INSERT INTO document_relationships
       (parent_document_type, parent_document_id, child_document_type, child_document_id)
       VALUES ('sales_invoices', $1, 'sales_returns', $2)`,
      [id, returnId],
    )
  }
}

// Reads delivery note lines for the return-form import dialog.
export async function getSalesDeliveryNoteLines(noteIds: string[]) {
  const session = await getUserSession()
  if (!session) {
    return { success: false as const, error: "Unauthorized" }
  }

  const ids = (noteIds || []).map(String).filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
  if (ids.length === 0) {
    return { success: false as const, error: "Aucun bon de livraison sÃ©lectionnÃ©" }
  }

  try {
    const notes = await query<{ id: string; customer_id: string; warehouse_id: string | null }>(
      `SELECT id, customer_id, warehouse_id FROM sales_delivery_notes WHERE id = ANY($1::uuid[])`,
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
       FROM sales_delivery_note_items
       WHERE delivery_note_id = ANY($1::uuid[])
       ORDER BY delivery_note_id, order_no`,
      [ids],
    )

    return { success: true as const, notes, lines }
  } catch (error: any) {
    console.error("Error fetching sales delivery note lines:", error)
    return { success: false as const, error: error.message || "Failed to fetch delivery note lines" }
  }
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
  const rates = await query<{ id: string; rate: number }>(
    `SELECT p.id, COALESCE(t.rate, 0) as rate
     FROM products p LEFT JOIN tax t ON p.tax_id = t.id
     WHERE p.id = ANY($1::uuid[])`,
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
        return { success: false, error: "QuantitÃ©s et prix des articles invalides." }
      }
    }

    // Items without a tax rate get the product's configured tax so the stored
    // totals match what other document flows use.
    await resolveTaxRates(items)

    let warehouseId = warehouseIdRaw
    if (!warehouseId) {
      const warehouse = await queryOne<{ id: string }>("SELECT id FROM warehouses ORDER BY id LIMIT 1")
      if (!warehouse) {
        return { success: false, error: "Aucun entrepÃ´t disponible." }
      }
      warehouseId = String(warehouse.id)
    }

    // Source documents (imported lines): delivery notes via the dialog,
    // invoices via the invoice detail "Create Return" entry.
    const parseSourceIds = (name: string) => {
      const raw = formData.get(name) as string | null
      if (!raw) return []
      try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed.map(String).filter((id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) : []
      } catch {
        return []
      }
    }
    const sourceNoteIds = parseSourceIds("source_note_ids")
    const sourceInvoiceIds = parseSourceIds("source_invoice_ids")

    const sourceError = await validateSalesReturnSources(sourceNoteIds, sourceInvoiceIds, customerId || undefined)
    if (sourceError) {
      return { success: false, error: sourceError }
    }

    const totals = computeReturnTotals(items)

    const returnId = await withTransaction(async () => {
      const salesReturn = await query<{ id: string }>(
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

      if (sourceNoteIds.length > 0 || sourceInvoiceIds.length > 0) {
        await linkSalesReturnSources(sourceNoteIds, sourceInvoiceIds, newId)
      }

      return newId
    })

    for (const id of sourceNoteIds) {
      revalidatePath(`/dashboard/sales/delivery-notes/${id}`)
    }
    for (const id of sourceInvoiceIds) {
      revalidatePath(`/dashboard/sales/invoices/${id}`)
    }
    revalidatePath("/dashboard/sales/delivery-notes")
    revalidatePath("/dashboard/sales/invoices")
    revalidatePath("/dashboard/sales/returns")
    return { success: true, id: returnId }
  } catch (error: any) {
    console.error("Error creating return:", error)
    return { success: false, error: error.message || "Failed to create return" }
  }
}

// Applies the stock effect of a draft return (via the document-header trigger).
export async function validateReturn(id: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: string }>(
      `UPDATE sales_returns SET status = 'validated', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'draft' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour est dÃ©jÃ  validÃ© ou introuvable." }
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
export async function cancelReturnValidation(id: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await queryOne<{ id: string }>(
      `UPDATE sales_returns SET status = 'draft', updated_by = $2, updated_at = NOW()
       WHERE id = $1 AND status = 'validated' RETURNING id`,
      [id, session.id],
    )
    if (!result) {
      return { success: false, error: "Le retour n'est pas validÃ©." }
    }

    revalidatePath("/dashboard/sales/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error cancelling return validation:", error)
    return { success: false, error: error.message || "Failed to cancel validation" }
  }
}

export async function deleteReturn(id: string) {
  const session = await getUserSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const sourceRows = await query<{ id: string; type: string }>(
      `SELECT parent_document_id as id, parent_document_type as type
       FROM document_relationships
       WHERE child_document_id = $1 AND child_document_type = 'sales_returns'`,
      [id],
    )

    await withTransaction(async () => {
      // For a validated return, removing the items fires their per-item
      // reversal (the header row still exists); a draft return never applied
      // anything, so the delete is stock-neutral.
      await query("DELETE FROM sales_return_items WHERE return_id = $1", [id])
      await query("DELETE FROM sales_returns WHERE id = $1", [id])

      // Release the source documents (delivery notes, invoices) the lines
      // were imported from.
      await query(
        `DELETE FROM document_relationships
         WHERE child_document_id = $1 AND child_document_type = 'sales_returns'`,
        [id],
      )
    })

    for (const row of sourceRows) {
      if (row.type === "sales_delivery_notes") {
        revalidatePath(`/dashboard/sales/delivery-notes/${row.id}`)
      } else if (row.type === "sales_invoices") {
        revalidatePath(`/dashboard/sales/invoices/${row.id}`)
      }
    }
    revalidatePath("/dashboard/sales/delivery-notes")
    revalidatePath("/dashboard/sales/invoices")
    revalidatePath("/dashboard/sales/returns")
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting return:", error)
    return { success: false, error: error.message || "Failed to delete return" }
  }
}
