"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateQuoteParams {
  customer_id: number
  lines: Array<{
    order_no: number
    product_id: number
    qte: number
    price: number
    net_amount: number
    tax_amount: number
    total_amount: number
    tax_id?: number | null
  }>
  date?: string
}

export async function createQuote(params: CreateQuoteParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { customer_id, date, lines } = params

  try {
    // Calculate totals from line items
    const total_ht = lines.reduce((sum, line) => sum + line.net_amount, 0)
    const total_tva = lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + total_tva

    // Determine the dominant tax.id (most common) to populate the FK column
    const taxId = lines.length > 0 ? lines[0].tax_id ?? null : null

    const quoteResult = await query<{ id: number }>(
      `INSERT INTO quotes (customer_id, date, total_ht, tva, total_tva, total_ttc, status, created_by, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7, NOW(), NOW())
      RETURNING id`,
      [customer_id, date || new Date().toISOString(), total_ht, taxId, total_tva, total_ttc, session.id],
    )

    const quoteId = quoteResult[0].id

    for (const line of lines) {
      await query(
        `INSERT INTO quote_items (
          quote_id, product_id, qty, price, total, order_no
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          quoteId,
          line.product_id,
          line.qte,
          line.price,
          line.total_amount,
          line.order_no,
        ],
      )
    }

    revalidatePath("/dashboard/sales/quotes")
    return { success: true, quoteId }
  } catch (error) {
    console.error("Create quote error:", error)
    return { success: false, error: "Failed to create quote" }
  }
}

export async function deleteQuote(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check if linked to a delivery note
    const relations = await query(
      `SELECT id FROM document_relationships 
       WHERE parent_document_id = $1 AND child_document_type = 'sales_delivery_notes'`,
      [id]
    )

    if (relations.length > 0) {
      return {
        success: false,
        error: "This quote cannot be deleted because it has been converted to a delivery note. Please delete the delivery note first."
      }
    }

    await query(
      `DELETE FROM quotes 
       WHERE id = $1`,
      [id],
    )

    revalidatePath("/dashboard/sales/quotes")
    return { success: true }
  } catch (error) {
    console.error("Delete quote error:", error)
    return { success: false, error: "Failed to delete quote" }
  }
}

export async function updateQuoteStatus(id: number, status: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE quotes
       SET status = $1, updated_by = $2, updated_at = NOW()
       WHERE id = $3`,
      [status.toLowerCase(), session.id, id],
    )

    revalidatePath("/dashboard/sales/quotes")
    return { success: true }
  } catch (error) {
    console.error("Update quote status error:", error)
    return { success: false, error: "Failed to update quote status" }
  }
}

export async function updateQuote(id: number, params: CreateQuoteParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { customer_id, date, lines } = params

  try {
    const total_ht = lines.reduce((sum, line) => sum + line.net_amount, 0)
    const total_tva = lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + total_tva

    const taxId = lines.length > 0 ? lines[0].tax_id ?? null : null

    await query(
      `UPDATE quotes
       SET customer_id = $1, date = $2, total_ht = $3, tva = $4, total_tva = $5, total_ttc = $6, updated_by = $7, updated_at = NOW()
       WHERE id = $8`,
      [customer_id, date || new Date().toISOString(), total_ht, taxId, total_tva, total_ttc, session.id, id],
    )

    await query(`DELETE FROM quote_items WHERE quote_id = $1`, [id])

    for (const line of lines) {
      await query(
        `INSERT INTO quote_items (
          quote_id, product_id, qty, price, total, order_no
        )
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

    revalidatePath("/dashboard/sales/quotes")
    revalidatePath(`/dashboard/sales/quotes/${id}`)
    return { success: true }
  } catch (error) {
    console.error("Update quote error:", error)
    return { success: false, error: "Failed to update quote" }
  }
}


