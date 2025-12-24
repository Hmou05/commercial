"use server"

import { query } from "@/lib/db"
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
      [data.customer_id, data.warehouse_id, total_ht, tva, total_ttc, session.id],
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
  } catch (error) {
    console.error("Error creating delivery note:", error)
    return { success: false, error: "Failed to create delivery note" }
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
  } catch (error) {
    console.error("Error updating delivery note:", error)
    return { success: false, error: "Failed to update delivery note" }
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
  } catch (error) {
    console.error("Delete delivery note error:", error)
    return { success: false, error: "Failed to delete delivery note" }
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
  } catch (error) {
    console.error("Update delivery note status error:", error)
    return { success: false, error: "Failed to update delivery note status" }
  }
}

export async function createDeliveryNoteFromQuote(quoteIds: string | string[], selectedLineItems?: string[]) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const ids = Array.isArray(quoteIds) ? quoteIds : [quoteIds]
  if (ids.length === 0) return { success: false, error: "No quotes selected" }

  try {
    const quotes = await query<any>(
      `SELECT 
        q.*,
        json_agg(
          json_build_object(
            'id', qi.id,
            'product_id', qi.product_id,
            'qty', qi.qty,
            'price', qi.price,
            'total', qi.total,
            'order_no', qi.order_no
          ) ORDER BY qi.order_no
        ) as products
      FROM quotes q
      LEFT JOIN quote_items qi ON q.id = qi.quote_id
      WHERE q.id = ANY($1)
      GROUP BY q.id`,
      [ids],
    )

    if (!quotes.length) {
      throw new Error("Quotes not found")
    }

    // Use customer from first quote
    const customerId = quotes[0].customer_id

    // Aggregation
    let productsToAdd: any[] = []
    for (const quote of quotes) {
      let qProducts = quote.products || []
      if (selectedLineItems && selectedLineItems.length > 0) {
        qProducts = qProducts.filter((p: any) => selectedLineItems.includes(p.id))
      }
      productsToAdd = [...productsToAdd, ...qProducts]
    }

    if (productsToAdd.length === 0) {
      return { success: false, error: "No products found to add" }
    }

    const total_ttc = productsToAdd.reduce((sum: number, p: any) => sum + Number.parseFloat(p.total), 0)
    // Assume 20% TVA for multi-quote conversion if not specified per item
    const total_ht = total_ttc / 1.2
    const total_tva = total_ttc - total_ht

    const deliveryNoteResult = await query<{ id: string }>(
      `INSERT INTO sales_delivery_notes (
        customer_id, date, total_ht, tva, total_ttc, status, created_by, created_at, updated_at
      ) VALUES ($1, NOW(), $2, $3, $4, 'draft', $5, NOW(), NOW())
      RETURNING id`,
      [customerId, total_ht, total_tva, total_ttc, session.id],
    )

    const deliveryNoteId = deliveryNoteResult[0].id

    // Insert items
    for (let i = 0; i < productsToAdd.length; i++) {
      const product = productsToAdd[i]
      await query(
        `INSERT INTO sales_delivery_note_items (
          delivery_note_id, order_no, product_id, qty, price, total
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [deliveryNoteId, i + 1, product.product_id, product.qty, product.price, product.total],
      )
    }

    // Create relationships
    for (const quoteId of ids) {
      await query(
        `INSERT INTO document_relationships 
         (parent_document_type, parent_document_id, child_document_type, child_document_id)
         VALUES ('quotes', $1, 'sales_delivery_notes', $2)`,
        [quoteId, deliveryNoteId]
      )
    }

    revalidatePath("/dashboard/sales/delivery-notes")
    return { success: true, deliveryNoteId }
  } catch (error) {
    console.error("Error creating delivery note from quotes:", error)
    return { success: false, error: "Failed to create delivery note from quotes" }
  }
}

export async function getAcceptedQuotes(customerId?: string) {
  const session = await getSession()
  if (!session) return []

  const params: any[] = []
  let queryStr = `
    SELECT q.*, c.name as customer_name
    FROM quotes q
    JOIN customers c ON q.customer_id = c.id
    WHERE q.status = 'accepted'
  `

  if (customerId) {
    queryStr += ` AND q.customer_id = $1`
    params.push(customerId)
  }

  queryStr += ` ORDER BY q.date DESC`

  return await query<any>(queryStr, params)
}

export async function getQuoteItems(quoteIds: string[]) {
  if (!quoteIds || quoteIds.length === 0) return []

  return await query<any>(
    `SELECT qi.*, p.name as product_name
     FROM quote_items qi
     JOIN products p ON qi.product_id = p.id
     WHERE qi.quote_id = ANY($1)
     ORDER BY qi.order_no`,
    [quoteIds]
  )
}
