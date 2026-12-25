"use server"

import { query, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateSupplierInvoiceParams {
  supplier_id: string
  invoice_id: string // NÂ° Facture Fournisseur
  warehouse_id?: string
  date?: string
  lines: Array<{
    order_no: number
    product_id: string
    qte: number
    price: number
    net_amount: number
    tax_rate?: number
    tax_amount: number
    total_amount: number
  }>
}

export async function createSupplierInvoice(params: CreateSupplierInvoiceParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { supplier_id, invoice_id, warehouse_id, date, lines } = params
  let createdInvoiceId: string | undefined

  try {
    if (!lines || lines.length === 0) {
      return { success: false, error: "La liste des articles est vide." }
    }

    for (const line of lines) {
      if (
        !(Number(line.qte) > 0) ||
        !Number.isFinite(Number(line.qte)) ||
        !(Number(line.price) >= 0) ||
        !Number.isFinite(Number(line.price))
      ) {
        return { success: false, error: "QuantitÃ©s et prix des articles invalides." }
      }
    }

    // All money is recomputed server-side from qty Ã— price. The per-line tax
    // is derived from the rate the form used (tax_amount / net) so the stored
    // totals match what the user saw, without trusting the client's sums.
    const recomputed = lines.map((line) => {
      const net = line.qte * line.price
      const rate =
        Number(line.net_amount) > 0
          ? Math.max(0, Math.min(100, (line.tax_amount / line.net_amount) * 100))
          : 0
      const tax = net * (rate / 100)
      return { ...line, computed_net: net, computed_tax: tax, computed_total: net + tax }
    })

    const total_ht = recomputed.reduce((sum, line) => sum + line.computed_net, 0)
    const total_ttc = recomputed.reduce((sum, line) => sum + line.computed_total, 0)

    await withTransaction(async () => {
      const invoiceResult = await query<{ id: string }>(
        `INSERT INTO purchase_invoices (supplier_id, invoice_id, warehouse_id, date, total_ht, total_ttc, status, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'unpaid', $7, NOW(), NOW())
         RETURNING id`,
        [supplier_id, invoice_id, warehouse_id, date || new Date().toISOString(), total_ht, total_ttc, session.id],
      )

      const newInvoiceId = invoiceResult[0].id

      for (const line of recomputed) {
        await query(
          `INSERT INTO purchase_invoice_items (
            invoice_id, product_id, qty, price, total, order_no
          )
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            newInvoiceId,
            line.product_id,
            line.qte,
            line.price,
            line.computed_total,
            line.order_no,
          ],
        )
      }
      createdInvoiceId = newInvoiceId
    })

    revalidatePath("/dashboard/purchase/invoices")
    return { success: true, invoiceId: createdInvoiceId }
  } catch (error: any) {
    console.error("Create supplier invoice error:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create invoice")
    return { success: false, error: message }
  }
}

export async function deleteSupplierInvoice(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const paymentCheck = await query<any>(
      `SELECT id FROM supplier_payment_allocations WHERE invoice_id = $1 LIMIT 1`,
      [id]
    )

    if (paymentCheck.length > 0) {
      return {
        success: false,
        error: "This invoice cannot be deleted because it has associated payments. Please delete the payments first."
      }
    }

    await withTransaction(async () => {
      // Delete items and header; the item-row trigger restores stock for
      // direct purchase invoices (no linked delivery note) and no-ops for
      // DN-linked ones while the relationship rows still exist.
      await query(`DELETE FROM purchase_invoice_items WHERE invoice_id = $1`, [id])
      await query(`DELETE FROM purchase_invoices WHERE id = $1`, [id])

      // Release the linked delivery notes so they can be invoiced again.
      await query(
        `UPDATE purchase_delivery_notes dn
         SET invoiced = FALSE
         WHERE dn.id IN (
           SELECT dr.parent_document_id
           FROM document_relationships dr
           WHERE dr.child_document_id = $1
             AND dr.child_document_type = 'purchase_invoices'
             AND dr.parent_document_type = 'purchase_delivery_notes'
         )`,
        [id],
      )

      // Remove the (now stale) relationship rows.
      await query(
        `DELETE FROM document_relationships
         WHERE child_document_id = $1 AND child_document_type = 'purchase_invoices'`,
        [id],
      )
    })

    revalidatePath("/dashboard/purchase/invoices")
    return { success: true }
  } catch (error) {
    console.error("Delete supplier invoice error:", error)
    // Surface database messages (e.g. "Insufficient stock: ..." from the
    // deferred stock trigger) instead of swallowing them.
    const message = error instanceof Error ? error.message : "Failed to delete invoice"
    return { success: false, error: message || "Failed to delete invoice" }
  }
}

export async function createSupplierInvoiceFromDN(deliveryNoteIds: string | string[], invoice_id: string, warehouse_id?: string, date?: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const ids = Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds]
  if (ids.length === 0) return { success: false, error: "No delivery notes selected" }
  let createdInvoiceId: string | undefined

  try {
    const deliveryNotes = await query<any>(
      `SELECT 
        pdn.*,
        json_agg(
          json_build_object(
            'id', pdni.id,
            'product_id', pdni.product_id,
            'qty', pdni.qty,
            'price', pdni.price,
            'tax_rate', t.rate,
            'total_ht', (pdni.qty * pdni.price),
            'total_ttc', (pdni.qty * pdni.price * (1 + COALESCE(t.rate, 0)/100)),
            'order_no', pdni.order_no
          ) ORDER BY pdni.order_no
        ) as products
      FROM purchase_delivery_notes pdn
      LEFT JOIN purchase_delivery_note_items pdni ON pdn.id = pdni.delivery_note_id
      LEFT JOIN products p ON pdni.product_id = p.id
      LEFT JOIN tax t ON p.tax_id = t.id
      WHERE pdn.id = ANY($1)
      GROUP BY pdn.id`,
      [ids],
    )

    if (!deliveryNotes.length) {
      throw new Error("Delivery notes not found")
    }

    const supplierId = deliveryNotes[0].supplier_id
    const finalWarehouseId = warehouse_id || deliveryNotes[0].warehouse_id

    let productsToAdd: any[] = []
    for (const dn of deliveryNotes) {
      productsToAdd = [...productsToAdd, ...(dn.products || [])]
    }

    if (productsToAdd.length === 0) {
      return { success: false, error: "No products found to add" }
    }

    const total_ht = productsToAdd.reduce((sum, p) => sum + Number(p.total_ht), 0)
    const total_ttc = productsToAdd.reduce((sum, p) => sum + Number(p.total_ttc), 0)

    await withTransaction(async () => {
      const invoiceResult = await query<{ id: string }>(
        `INSERT INTO purchase_invoices (
          supplier_id, invoice_id, warehouse_id, date, total_ht, total_ttc, status, created_by, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 'unpaid', $7, NOW(), NOW())
        RETURNING id`,
        [supplierId, invoice_id, finalWarehouseId, date || new Date().toISOString(), total_ht, total_ttc, session.id],
      )

      const newInvoiceId = invoiceResult[0].id
      createdInvoiceId = newInvoiceId

      // Create relationships & Mark as Invoiced
      for (const dnId of ids) {
        await query(
          `INSERT INTO document_relationships
           (parent_document_type, parent_document_id, child_document_type, child_document_id)
           VALUES ('purchase_delivery_notes', $1, 'purchase_invoices', $2)`,
          [dnId, newInvoiceId]
        )
        await query(`UPDATE purchase_delivery_notes SET invoiced = TRUE WHERE id = $1`, [dnId])
      }

      // Insert items
      for (let i = 0; i < productsToAdd.length; i++) {
        const product = productsToAdd[i]
        await query(
          `INSERT INTO purchase_invoice_items (
            invoice_id, order_no, product_id, qty, price, total
          ) VALUES ($1, $2, $3, $4, $5, $6)`,
          [newInvoiceId, i + 1, product.product_id, product.qty, product.price, product.total_ttc],
        )
      }
    })

    revalidatePath("/dashboard/purchase/invoices")
    return { success: true, invoiceId: createdInvoiceId }
  } catch (error: any) {
    console.error("Error creating supplier invoice from delivery notes:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create invoice from delivery notes")
    return { success: false, error: message }
  }
}
