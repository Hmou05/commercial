"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface CreateSupplierInvoiceParams {
  supplier_id: string
  warehouse_id?: string
  lines: Array<{
    order_no: number
    product_id: string
    qte: number
    price: number
    net_amount: number
    tax_amount: number
    total_amount: number
  }>
}

export async function createSupplierInvoice(params: CreateSupplierInvoiceParams) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { supplier_id, warehouse_id, lines } = params

  try {
    // Calculate totals
    const total_ht = lines.reduce((sum, line) => sum + line.net_amount, 0)
    const total_ttc = lines.reduce((sum, line) => sum + line.total_amount, 0)

    const invoiceResult = await query<{ id: string }>(
      `INSERT INTO purchase_invoices (supplier_id, warehouse_id, date, total_ht, total_ttc, status, created_by, created_at, updated_at)
       VALUES ($1, $2, NOW(), $3, $4, 'unpaid', $5, NOW(), NOW())
       RETURNING id`,
      [supplier_id, warehouse_id, total_ht, total_ttc, session.id],
    )

    const invoiceId = invoiceResult[0].id

    for (const line of lines) {
      await query(
        `INSERT INTO purchase_invoice_items (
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

    revalidatePath("/dashboard/purchase/invoices")
    return { success: true, invoiceId }
  } catch (error) {
    console.error("Create supplier invoice error:", error)
    return { success: false, error: "Failed to create invoice" }
  }
}

export async function deleteSupplierInvoice(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const paymentCheck = await query<any>(
      `SELECT id FROM supplier_payments WHERE invoice_id = $1 LIMIT 1`,
      [id]
    )

    if (paymentCheck.length > 0) {
      return {
        success: false,
        error: "This invoice cannot be deleted because it has associated payments. Please delete the payments first."
      }
    }

    await query(
      `DELETE FROM purchase_invoices 
       WHERE id = $1`,
      [id],
    )

    revalidatePath("/dashboard/purchase/invoices")
    return { success: true }
  } catch (error) {
    console.error("Delete supplier invoice error:", error)
    return { success: false, error: "Failed to delete invoice" }
  }
}

export async function createSupplierInvoiceFromDN(deliveryNoteIds: string | string[], warehouse_id?: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const ids = Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds]
  if (ids.length === 0) return { success: false, error: "No delivery notes selected" }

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

    const invoiceResult = await query<{ id: string }>(
      `INSERT INTO purchase_invoices (
        supplier_id, warehouse_id, date, total_ht, total_ttc, status, created_by, created_at, updated_at
      ) VALUES ($1, $2, NOW(), $3, $4, 'unpaid', $5, NOW(), NOW())
      RETURNING id`,
      [supplierId, finalWarehouseId, total_ht, total_ttc, session.id],
    )

    const invoiceId = invoiceResult[0].id

    // Create relationships BEFORE items
    for (const dnId of ids) {
      await query(
        `INSERT INTO document_relationships 
         (parent_document_type, parent_document_id, child_document_type, child_document_id)
         VALUES ('purchase_delivery_notes', $1, 'purchase_invoices', $2)`,
        [dnId, invoiceId]
      )
    }

    // Insert items
    for (let i = 0; i < productsToAdd.length; i++) {
      const product = productsToAdd[i]
      await query(
        `INSERT INTO purchase_invoice_items (
          invoice_id, order_no, product_id, qty, price, total
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [invoiceId, i + 1, product.product_id, product.qty, product.price, product.total_ttc],
      )
    }

    revalidatePath("/dashboard/purchase/invoices")
    return { success: true, invoiceId }
  } catch (error) {
    console.error("Error creating supplier invoice from delivery notes:", error)
    return { success: false, error: "Failed to create invoice from delivery notes" }
  }
}
