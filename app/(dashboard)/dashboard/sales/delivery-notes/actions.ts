"use server"

import { query, queryOne, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface LineItem {
  order_no: number
  product_id: string
  qte: number
  price: number
  net_amount: number
  tax_amount: number
  total_amount: number
}

export async function createDeliveryNote(data: {
  customer_id: string
  project_id?: string | null
  warehouse_id: string
  lines: LineItem[]
  date?: string
  sourceQuoteIds?: string[]
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  let noteId: string | undefined
  try {
    if (!data.lines || data.lines.length === 0) {
      return { success: false, error: "Le bon de livraison ne peut pas Ãªtre vide. Veuillez ajouter au moins un article." }
    }

    // Validate stock before creating the delivery note
    if (data.warehouse_id) {
      const productIds = [...new Set(data.lines.map((l) => l.product_id))]
      const products = await query<{ id: string; product_type: string }>(
        `SELECT id, product_type FROM products WHERE id = ANY($1::uuid[])`,
        [productIds],
      )
      const productTypeMap = new Map(products.map((p) => [p.id, p.product_type]))

      for (const line of data.lines) {
        const ptype = productTypeMap.get(line.product_id)
        if (ptype === "service") continue

        if (ptype === "composed") {
          const components = await query<{ component_product_id: string; quantity: number }>(
            `SELECT component_product_id, quantity FROM product_components WHERE kit_product_id = $1`,
            [line.product_id],
          )
          for (const comp of components) {
            const compStock = await query<{ qty: number }>(
              `SELECT COALESCE(SUM(qty), 0) as qty FROM stock WHERE product_id = $1 AND warehouse_id = $2`,
              [comp.component_product_id, data.warehouse_id],
            )
            const needed = line.qte * Number(comp.quantity)
            const available = Number(compStock[0]?.qty || 0)
            if (needed > available) {
              const compName = await query<{ name: string }>(
                `SELECT name FROM products WHERE id = $1`,
                [comp.component_product_id],
              )
              return {
                success: false,
                error: `Stock insuffisant pour le composant "${compName[0]?.name || "#" + comp.component_product_id}" du kit. Requis: ${needed}, disponible: ${available}`,
              }
            }
          }
        } else {
          const stock = await query<{ qty: number }>(
            `SELECT COALESCE(SUM(qty), 0) as qty FROM stock WHERE product_id = $1 AND warehouse_id = $2`,
            [line.product_id, data.warehouse_id],
          )
          const available = Number(stock[0]?.qty || 0)
          if (line.qte > available) {
            const productName = await query<{ name: string }>(
              `SELECT name FROM products WHERE id = $1`,
              [line.product_id],
            )
            return {
              success: false,
              error: `Stock insuffisant pour "${productName[0]?.name || "#" + line.product_id}". Requis: ${line.qte}, disponible: ${available}`,
            }
          }
        }
      }
    }

    // Calculate totals
    const total_ht = data.lines.reduce((sum, line) => sum + line.net_amount, 0)
    const tva = data.lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + tva

    // Header + items + quote links are written atomically.
    await withTransaction(async () => {
      const noteResult = await query<{ id: string }>(
        `INSERT INTO sales_delivery_notes (customer_id, project_id, warehouse_id, date, total_ht, tva, total_ttc, status, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', $8, NOW(), NOW())
         RETURNING id`,
        [data.customer_id, data.project_id || null, data.warehouse_id || null, data.date || new Date().toISOString(), total_ht, tva, total_ttc, session.id],
      )

      noteId = noteResult[0].id

      for (const line of data.lines) {
        await query(
          `INSERT INTO sales_delivery_note_items
           (delivery_note_id, product_id, qty, price, total, order_no)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            noteId,
            line.product_id,
            line.qte,
            line.price,
            line.total_amount,
            line.order_no,
          ],
        )
      }

      // Create relationships if source quotes were provided
      if (data.sourceQuoteIds && data.sourceQuoteIds.length > 0) {
        for (const quoteId of data.sourceQuoteIds) {
          await query(
            `INSERT INTO document_relationships
             (parent_document_type, parent_document_id, child_document_type, child_document_id)
             VALUES ('quotes', $1, 'sales_delivery_notes', $2)`,
            [quoteId, noteId]
          )
        }
      }
    })

    revalidatePath("/dashboard/sales/delivery-notes")
    return { success: true, deliveryNoteId: noteId }
  } catch (error: any) {
    console.error("Error creating delivery note:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create delivery note")
    return { success: false, error: message }
  }
}

export async function updateDeliveryNote(id: string, data: {
  customer_id: string
  warehouse_id: string
  lines: LineItem[]
  date?: string
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check if linked to any paid invoices
    const invoiceStatus = await query<any>(`
      SELECT i.status
      FROM sales_invoices i
      JOIN document_relationships dr ON i.id = dr.child_document_id
      WHERE dr.parent_document_id = $1 AND dr.child_document_type = 'sales_invoices'
    `, [id])

    const hasPaidInvoices = invoiceStatus.some((i: any) => i.status === 'paid' || i.status === 'partially_paid')

    if (hasPaidInvoices) {
      return {
        success: false,
        error: "This delivery note cannot be updated because it is linked to a paid or partially paid invoice."
      }
    }

    // Calculate totals
    const total_ht = data.lines.reduce((sum, line) => sum + line.net_amount, 0)
    const tva = data.lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + tva

    await withTransaction(async () => {
      await query(
        `UPDATE sales_delivery_notes
         SET customer_id = $1, warehouse_id = $2, date = $3, total_ht = $4, tva = $5, total_ttc = $6, updated_at = NOW()
         WHERE id = $7`,
        [data.customer_id, data.warehouse_id, data.date || new Date().toISOString(), total_ht, tva, total_ttc, id],
      )

      // Delete old items
      await query(`DELETE FROM sales_delivery_note_items WHERE delivery_note_id = $1`, [id])

      // Insert new items
      for (const line of data.lines) {
        await query(
          `INSERT INTO sales_delivery_note_items
           (delivery_note_id, product_id, qty, price, total, order_no)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id,
            line.product_id,
            line.qte,
            line.price,
            line.total_amount,
            line.order_no,
          ],
        )
      }
    })

    revalidatePath("/dashboard/sales/delivery-notes")
    revalidatePath(`/dashboard/sales/delivery-notes/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error updating delivery note:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to update delivery note")
    return { success: false, error: message }
  }
}

export async function deleteDeliveryNote(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check if linked to an invoice
    const relations = await query(
      `SELECT id FROM document_relationships
       WHERE parent_document_id = $1 AND child_document_type = 'sales_invoices'`,
      [id]
    )

    if (relations.length > 0) {
      return {
        success: false,
        error: "This delivery note cannot be deleted because it is linked to an invoice. Please delete the invoice first."
      }
    }

    // Check if a return was created from this note
    const linkedReturns = await query(
      `SELECT id FROM document_relationships
       WHERE parent_document_id = $1 AND parent_document_type = 'sales_delivery_notes'
         AND child_document_type = 'sales_returns'`,
      [id]
    )

    if (linkedReturns.length > 0) {
      return {
        success: false,
        error: "This delivery note cannot be deleted because it is linked to a return. Please delete the return first."
      }
    }

    await withTransaction(async () => {
      // Delete the items explicitly so the per-item triggers still see the
      // (not-yet-deleted) header row and correctly reverse any stock that a
      // validated delivery note had applied. A cascade delete alone wouldn't.
      await query(`DELETE FROM sales_delivery_note_items WHERE delivery_note_id = $1`, [id])
      await query(
        `DELETE FROM sales_delivery_notes
         WHERE id = $1`,
        [id],
      )

      // Release the source quotes so they can be deleted or converted again.
      // Without this the stale relationship row keeps deleteQuote blocked with
      // a "converted to a delivery note" error forever.
      await query(
        `DELETE FROM document_relationships
         WHERE child_document_id = $1
           AND child_document_type = 'sales_delivery_notes'`,
        [id],
      )
    })

    revalidatePath("/dashboard/sales/delivery-notes")
    return { success: true }
  } catch (error: any) {
    console.error("Delete delivery note error:", error)
    return { success: false, error: error.message || "Failed to delete delivery note" }
  }
}

export async function updateDeliveryNoteStatus(id: string, status: 'draft' | 'validated') {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE sales_delivery_notes 
       SET status = $1, updated_by = $2, updated_at = NOW()
       WHERE id = $3`,
      [status, session.id, id],
    )

    revalidatePath("/dashboard/sales/delivery-notes")
    revalidatePath(`/dashboard/sales/delivery-notes/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Update delivery note status error:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : "Failed to update delivery note status"
    return { success: false, error: message }
  }
}

// End of actions

export async function createDeliveryNoteFromQuote(
  quoteId: string,
  notes: string = "",
  selectedLineItems?: number[] | string[]
) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    // 1. Fetch Quote
    const quoteRes = await queryOne<any>("SELECT * FROM quotes WHERE id = $1", [quoteId])
    if (!quoteRes) throw new Error("Quote not found")

    // 2-5. Create DN, copy items, update totals and link documents atomically.
    // The project link (if the quote belongs to a project) carries over: the
    // budget chain quote -> BL stays inside the project.
    const dnId = await withTransaction(async () => {
      const dnRes = await query<{ id: string }>(
        `INSERT INTO sales_delivery_notes (
          customer_id, project_id, date, status, total_ht, tva, total_ttc, notes, created_by
        ) VALUES ($1, $2, NOW(), 'draft', 0, 0, 0, $3, $4) RETURNING id`,
        [quoteRes.customer_id, quoteRes.project_id || null, notes || `Created from Quote #${quoteRes.quote_number}`, session.id]
      )
      const newDnId = dnRes[0].id

      // 3. Copy items
      await query(
        `INSERT INTO sales_delivery_note_items (delivery_note_id, product_id, qty, price, total, order_no)
         SELECT $1, product_id, qty, price, total, order_no
         FROM quote_items
         WHERE quote_id = $2 ${selectedLineItems ? "AND id = ANY($3)" : ""}`,
        selectedLineItems ? [newDnId, quoteId, selectedLineItems] : [newDnId, quoteId]
      )

      // 4. Update DN totals
      await query(
        `UPDATE sales_delivery_notes
         SET
           total_ht = (SELECT COALESCE(SUM(total), 0) FROM sales_delivery_note_items WHERE delivery_note_id = $1),
           total_ttc = (SELECT COALESCE(SUM(total), 0) FROM sales_delivery_note_items WHERE delivery_note_id = $1), -- Simplified for now
           tva = 0
         WHERE id = $1`,
        [newDnId]
      )

      // 5. Link documents
      await query(
        `INSERT INTO document_relationships (parent_document_id, parent_document_type, child_document_id, child_document_type)
         VALUES ($1, 'quotes', $2, 'sales_delivery_notes')`,
        [quoteId, newDnId]
      )

      return newDnId
    })

    revalidatePath("/dashboard/sales/delivery-notes")
    return { success: true, id: dnId }
  } catch (error: any) {
    console.error("Error creating DN from Quote:", error)
    return { success: false, error: error.message || "Failed to convert quote" }
  }
}
