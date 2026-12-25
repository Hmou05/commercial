"use server"

import { query, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateQuoteParams {
  customer_id: string
  project_id?: string | null
  title?: string | null
  lines: Array<{
    order_no: number
    product_id: string
    qte: number
    price: number
    net_amount: number
    tax_amount: number
    total_amount: number
  }>
  date?: string
}

export async function createQuote(params: CreateQuoteParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { customer_id, project_id, title, date, lines } = params

  try {
    // A quote inside a project is a budget entry and must carry a title.
    const quoteTitle = (title ?? "").trim() || null
    if (project_id && !quoteTitle) {
      return { success: false, error: "Un devis de projet doit porter un titre (le budget du projet)." }
    }

    // Calculate totals from line items
    const total_ht = lines.reduce((sum, line) => sum + line.net_amount, 0)
    const total_tva = lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + total_tva

    const quoteId = await withTransaction(async () => {
      const quoteResult = await query<{ id: string }>(
        `INSERT INTO quotes (customer_id, project_id, title, date, total_ht, tva, total_ttc, status, created_by, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NULL, $6, 'draft', $7, NOW(), NOW())
        RETURNING id`,
        [customer_id, project_id || null, quoteTitle, date || new Date().toISOString(), total_ht, total_ttc, session.id],
      )

      const newQuoteId = quoteResult[0].id

      for (const line of lines) {
        await query(
          `INSERT INTO quote_items (
            quote_id, product_id, qty, price, total, order_no
          )
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            newQuoteId,
            line.product_id,
            line.qte,
            line.price,
            line.total_amount,
            line.order_no,
          ],
        )
      }
      return newQuoteId
    })

    revalidatePath("/dashboard/sales/quotes")
    return { success: true, quoteId }
  } catch (error) {
    console.error("Create quote error:", error)
    return { success: false, error: "Failed to create quote" }
  }
}

export async function deleteQuote(id: string) {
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

export async function updateQuoteStatus(id: string, status: string) {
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
