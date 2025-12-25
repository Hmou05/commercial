"use server"

import { query, queryOne } from "@/lib/db"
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
  warehouse_id: string
  lines: LineItem[]
  sourceQuoteIds?: string[]
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Calculate totals
    const total_ht = data.lines.reduce((sum, line) => sum + line.net_amount, 0)
    const tva = data.lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + tva

    const noteResult = await query<{ id: string }>(
      `INSERT INTO sales_delivery_notes (customer_id, warehouse_id, date, total_ht, tva, total_ttc, status, created_by, created_at, updated_at)
       VALUES ($1, $2, NOW(), $3, $4, $5, 'draft', $6, NOW(), NOW())
       RETURNING id`,
      [data.customer_id, data.warehouse_id || null, total_ht, tva, total_ttc, session.id],
    )

    const noteId = noteResult[0].id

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

    revalidatePath("/dashboard/sales/delivery-notes")
    return { success: true, deliveryNoteId: noteId }
  } catch (error: any) {
    console.error("Error creating delivery note:", error)
    return { success: false, error: error.message || "Failed to create delivery note" }
  }
}

export async function updateDeliveryNote(id: string, data: {
  customer_id: string
  warehouse_id: string
  lines: LineItem[]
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

    await query(
      `UPDATE sales_delivery_notes 
       SET customer_id = $1, warehouse_id = $2, total_ht = $3, tva = $4, total_ttc = $5, updated_at = NOW()
       WHERE id = $6`,
      [data.customer_id, data.warehouse_id, total_ht, tva, total_ttc, id],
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

    revalidatePath("/dashboard/sales/delivery-notes")
    revalidatePath(`/dashboard/sales/delivery-notes/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error updating delivery note:", error)
    return { success: false, error: error.message || "Failed to update delivery note" }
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

    await query(
      `DELETE FROM sales_delivery_notes 
       WHERE id = $1`,
      [id],
    )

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
