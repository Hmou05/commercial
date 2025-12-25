"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import type { InvoiceLineItem, InvoiceStatus } from "@/lib/types"

export async function createInvoice(data: {
  customer_id: string
  lines: InvoiceLineItem[]
  status?: InvoiceStatus
  due_date?: string
  notes?: string
  warehouse_id?: string
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const result = await query(
      `INSERT INTO sales_invoices (
        id, 
        invoice_number, 
        customer_id, 
        date, 
        due_date, 
        status, 
        total_ht, 
        total_ttc, 
        notes, 
        user_id,
        warehouse_id
      ) VALUES (
        gen_random_uuid(),
        (SELECT 'INV-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD((COUNT(*) + 1)::text, 5, '0') FROM sales_invoices),
        $1,
        CURRENT_DATE,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8
      ) RETURNING id`,
      [
        data.customer_id,
        data.due_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        data.status || "unpaid",
        data.lines.reduce((acc, line) => acc + line.price * line.qty, 0),
        data.lines.reduce(
          (acc, line) => acc + line.price * line.qty * (1 + (line.tax_rate || 20) / 100),
          0,
        ),
        data.notes || "",
        session.id,
        data.warehouse_id,
      ],
    )

    const invoiceId = result[0].id

    for (const line of data.lines) {
      await query(
        `INSERT INTO sales_invoice_items (
          id, invoice_id, product_id, qty, price, total, order_no
        ) VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)`,
        [
          invoiceId,
          line.product_id,
          line.qty,
          line.price,
          line.qty * line.price,
          line.order_no || 0,
        ],
      )
    }

    revalidatePath("/dashboard/sales/invoices")
    return { success: true, id: invoiceId }
  } catch (error) {
    console.error("Error creating invoice:", error)
    return { success: false, error: "Failed to create invoice" }
  }
}

export async function createInvoiceFromDeliveryNote(
  deliveryNoteIds: string | string[],
  selectedLineItems?: string[],
  warehouse_id?: string,
) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  const userId = session.id

  try {
    const ids = Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds]

    // 1. Create Invoice
    const invoiceRes = await query<{ id: string }>(
      `INSERT INTO sales_invoices (
          id, invoice_number, customer_id, date, due_date, status, total_ht, total_ttc, notes, user_id, warehouse_id
        )
        SELECT 
          gen_random_uuid(),
          (SELECT 'INV-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD((COUNT(*) + 1)::text, 5, '0') FROM sales_invoices),
          customer_id,
          CURRENT_DATE,
          CURRENT_DATE + 30,
          'unpaid',
          0, -- Computed later
          0,
          'Created from Delivery Notes: ' || array_to_string(ARRAY(SELECT delivery_note_number FROM sales_delivery_notes WHERE id = ANY($1)), ', '),
          $2,
          $3
        FROM sales_delivery_notes 
        WHERE id = $1[1]
        RETURNING id`,
      [ids, userId, warehouse_id],
    )

    const invoiceId = invoiceRes[0].id

    // 2. Link Delivery Notes to Invoice
    // We use the document_relationships table based on the new schema
    for (const dnId of ids) {
      await query(
        `INSERT INTO document_relationships (parent_document_id, parent_document_type, child_document_id, child_document_type) VALUES ($1, 'sales_invoice', $2, 'sales_delivery_note')`,
        [invoiceId, dnId]
      )
    }

    // 3. Copy Items
    await query(
      `INSERT INTO sales_invoice_items (id, invoice_id, product_id, qty, price, total, order_no)
       SELECT 
         gen_random_uuid(), 
         $1, 
         product_id, 
         qty, 
         price, 
         total, 
         order_no
       FROM sales_delivery_note_items sdn_items
       WHERE delivery_note_id = ANY($2)`,
      [invoiceId, ids]
    )

    // 4. Update Invoice Totals
    // Get tax rate from products table since items don't store it directly in this schema but we need it for TTC calculation
    // sales_invoice_items has 'total' (HT usually). 
    // We need to sum total_ht and total_ttc.
    // total_ttc = sum( item.total * (1 + product.tax_rate/100) )

    await query(
      `UPDATE sales_invoices 
       SET 
         total_ht = (SELECT COALESCE(SUM(total), 0) FROM sales_invoice_items WHERE invoice_id = $1),
         total_ttc = (
           SELECT COALESCE(SUM(
             sii.total * (1 + (SELECT rate FROM tax WHERE id = p.tax_id)/100)
           ), 0)
           FROM sales_invoice_items sii
           JOIN products p ON p.id = sii.product_id
           WHERE sii.invoice_id = $1
         ),
         total_tva = (
           SELECT COALESCE(SUM(
             sii.total * ((SELECT rate FROM tax WHERE id = p.tax_id)/100)
           ), 0)
           FROM sales_invoice_items sii
           JOIN products p ON p.id = sii.product_id
           WHERE sii.invoice_id = $1
         )
       WHERE id = $1`,
      [invoiceId]
    )

    revalidatePath("/dashboard/sales/invoices")
    return { success: true, id: invoiceId }

  } catch (error) {
    console.error("Error creating invoice from DN:", error)
    return { success: false, error: "Failed to create invoice from delivery notes" }
  }
}

export async function deleteInvoice(id: string) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    // Check for payments
    const payments = await query("SELECT id FROM customer_payments WHERE invoice_id = $1", [id])
    if (payments.length > 0) {
      return { success: false, error: "Cannot delete invoice with associated payments" }
    }

    // Delete relationships
    await query("DELETE FROM document_relationships WHERE parent_document_id = $1 AND parent_document_type = 'sales_invoice'", [id])

    // Delete items
    await query("DELETE FROM sales_invoice_items WHERE invoice_id = $1", [id])

    // Delete invoice
    await query("DELETE FROM sales_invoices WHERE id = $1", [id])

    revalidatePath("/dashboard/sales/invoices")
    return { success: true }
  } catch (error) {
    console.error("Error deleting invoice:", error)
    return { success: false, error: "Failed to delete invoice" }
  }
}

export async function getValidatedDeliveryNotes() {
  const session = await getSession()
  if (!session) return []

  try {
    // Fetch DNs that are validated and NOT linked to any invoice
    // Check document_relationships table
    return await query<any>(`
      SELECT * FROM sales_delivery_notes 
      WHERE status = 'validated' 
      AND id NOT IN (
        SELECT child_document_id 
        FROM document_relationships 
        WHERE child_document_type = 'sales_delivery_note' 
        AND parent_document_type = 'sales_invoice'
      )
      ORDER BY date DESC
    `)
  } catch (error) {
    return []
  }
}
