"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateInvoiceParams {
  customer_id: string
  lines: Array<{
    order_no: number
    product_id: string
    qte: number
    price: number
    net_amount: number
    tax_amount: number
    total_amount: number
  }>
  sourceDeliveryNoteIds?: string[]
}

export async function createInvoice(params: CreateInvoiceParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { customer_id, lines } = params

  try {
    // Calculate totals
    const total_ht = lines.reduce((sum, line) => sum + line.net_amount, 0)
    const total_tva = lines.reduce((sum, line) => sum + line.tax_amount, 0)
    const total_ttc = total_ht + total_tva

    const invoiceResult = await query<{ id: string }>(
      `INSERT INTO sales_invoices (customer_id, date, total_ht, total_tva, total_ttc, status, created_by, created_at, updated_at)
       VALUES ($1, NOW(), $2, $3, $4, 'unpaid', $5, NOW(), NOW())
       RETURNING id`,
      [customer_id, total_ht, total_tva, total_ttc, session.id],
    )

    const invoiceId = invoiceResult[0].id

    for (const line of lines) {
      await query(
        `INSERT INTO sales_invoice_items (
          invoice_id, product_id, qty, price, total, order_no
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          invoiceId,
          line.product_id,
          line.qte,
          line.price,
          line.total_amount,
          line.order_no,
        ],
      )
    }

    // Create relationships if source delivery notes were provided
    if (params.sourceDeliveryNoteIds && params.sourceDeliveryNoteIds.length > 0) {
      for (const dnId of params.sourceDeliveryNoteIds) {
        await query(
          `INSERT INTO document_relationships 
           (parent_document_type, parent_document_id, child_document_type, child_document_id)
           VALUES ('sales_delivery_notes', $1, 'sales_invoices', $2)`,
          [dnId, invoiceId]
        )
      }
    }

    revalidatePath("/dashboard/sales/invoices")
    return { success: true, invoiceId }
  } catch (error) {
    console.error("Create invoice error:", error)
    return { success: false, error: "Failed to create invoice" }
  }
}

export async function createInvoiceFromDeliveryNote(
  deliveryNoteIds: string | string[],
  userId: string,
  selectedLineItems?: string[],
) {
  const ids = Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds]
  if (ids.length === 0) return { success: false, error: "No delivery notes selected" }

  try {
    const deliveryNotes = await query<any>(
      `SELECT 
        sdn.*,
        json_agg(
          json_build_object(
            'id', sdni.id,
            'product_id', sdni.product_id,
            'qty', sdni.qty,
            'price', sdni.price,
            'total', sdni.total,
            'order_no', sdni.order_no
          ) ORDER BY sdni.order_no
        ) as products
      FROM sales_delivery_notes sdn
      LEFT JOIN sales_delivery_note_items sdni ON sdn.id = sdni.delivery_note_id
      WHERE sdn.id = ANY($1)
      GROUP BY sdn.id`,
      [ids],
    )

    if (!deliveryNotes.length) {
      throw new Error("Delivery notes not found")
    }

    const customerId = deliveryNotes[0].customer_id

    let productsToAdd: any[] = []
    for (const dn of deliveryNotes) {
      let dnProducts = dn.products || []
      if (selectedLineItems && selectedLineItems.length > 0) {
        dnProducts = dnProducts.filter((p: any) => selectedLineItems.includes(p.id))
      }
      productsToAdd = [...productsToAdd, ...dnProducts]
    }

    if (productsToAdd.length === 0) {
      return { success: false, error: "No products found to add" }
    }

    const total_ttc = productsToAdd.reduce((sum: number, p: any) => sum + Number.parseFloat(p.total), 0)
    const total_ht = total_ttc / 1.2
    const total_tva = total_ttc - total_ht

    const invoiceResult = await query<{ id: string }>(
      `INSERT INTO sales_invoices (
        customer_id, date, total_ht, total_tva, total_ttc, status, created_by, created_at, updated_at
      ) VALUES ($1, NOW(), $2, $3, $4, 'unpaid', $5, NOW(), NOW())
      RETURNING id`,
      [customerId, total_ht, total_tva, total_ttc, userId],
    )

    const invoiceId = invoiceResult[0].id

    // Insert items
    for (let i = 0; i < productsToAdd.length; i++) {
      const product = productsToAdd[i]
      await query(
        `INSERT INTO sales_invoice_items (
          invoice_id, order_no, product_id, qty, price, total
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [invoiceId, i + 1, product.product_id, product.qty, product.price, product.total],
      )
    }

    // Create relationships
    for (const dnId of ids) {
      await query(
        `INSERT INTO document_relationships 
         (parent_document_type, parent_document_id, child_document_type, child_document_id)
         VALUES ('sales_delivery_notes', $1, 'sales_invoices', $2)`,
        [dnId, invoiceId]
      )
    }

    revalidatePath("/dashboard/sales/invoices")
    return { success: true, invoiceId }
  } catch (error) {
    console.error("Error creating invoice from delivery notes:", error)
    return { success: false, error: "Failed to create invoice from delivery notes" }
  }
}



export async function deleteInvoice(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `DELETE FROM sales_invoices 
       WHERE id = $1`,
      [id],
    )

    revalidatePath("/dashboard/sales/invoices")
    return { success: true }
  } catch (error) {
    console.error("Delete invoice error:", error)
    return { success: false, error: "Failed to delete invoice" }
  }
}

export async function getValidatedDeliveryNotes(customerId?: string) {
  const session = await getSession()
  if (!session) return []

  const params: any[] = []
  let queryStr = `
    SELECT sdn.*, c.name as customer_name
    FROM sales_delivery_notes sdn
    JOIN customers c ON sdn.customer_id = c.id
    WHERE sdn.status = 'validated'
  `

  if (customerId) {
    queryStr += ` AND sdn.customer_id = $1`
    params.push(customerId)
  }

  queryStr += ` ORDER BY sdn.date DESC`

  return await query<any>(queryStr, params)
}

export async function getDeliveryNoteItems(deliveryNoteIds: string[]) {
  if (!deliveryNoteIds || deliveryNoteIds.length === 0) return []

  return await query<any>(
    `SELECT sdni.*, p.name as product_name
     FROM sales_delivery_note_items sdni
     JOIN products p ON sdni.product_id = p.id
     WHERE sdni.delivery_note_id = ANY($1)
     ORDER BY sdni.order_no`,
    [deliveryNoteIds]
  )
}
