"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import type { InvoiceLineItem, InvoiceStatus } from "@/lib/types"
import { processNotification } from "@/lib/notification-service-server"

export async function createInvoice(data: {
  customer_id: number
  lines: InvoiceLineItem[]
  status?: InvoiceStatus
  due_date?: string
  date?: string
  notes?: string
  warehouse_id?: number
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const total_ht = data.lines.reduce((acc, line) => acc + line.price * line.qty, 0)
    const total_ttc = data.lines.reduce(
      (acc, line) => acc + line.price * line.qty * (1 + (line.tax_rate || 20) / 100),
      0,
    )
    const total_tva = total_ttc - total_ht

    const result = await query<{ id: number; invoice_number: number }>(
      `INSERT INTO sales_invoices (
        customer_id, 
        date, 
        due_date, 
        status, 
        total_ht, 
        total_tva,
        total_ttc, 
        notes, 
        created_by,
        warehouse_id
      ) VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9,
        $10
      ) RETURNING id, invoice_number`,
      [
        data.customer_id,
        data.date || new Date().toISOString().split('T')[0],
        data.due_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        data.status || "unpaid",
        total_ht,
        total_tva,
        total_ttc,
        data.notes || "",
        session.id,
        data.warehouse_id,
      ],
    )

    const invoiceId = result[0].id
    const invoiceNumber = result[0].invoice_number

    for (const line of data.lines) {
      await query(
        `INSERT INTO sales_invoice_items (
          invoice_id, product_id, qty, price, total, order_no
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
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

    await processNotification({
      userId: session.id,
      title: "Invoice Created",
      message: `Invoice INV-${invoiceNumber} has been created successfully.`,
      notificationType: "SYSTEM_ALERT",
      relatedEntityType: "INVOICE",
      relatedEntityId: invoiceId,
    });

    revalidatePath("/dashboard/sales/invoices")
    return { success: true, id: invoiceId }
  } catch (error: any) {
    console.error("Error creating invoice:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create invoice")
    return { success: false, error: message }
  }
}

export async function createInvoiceFromDeliveryNote(
  deliveryNoteIds: number | number[],
  selectedLineItems?: number[],
  warehouse_id?: number,
  date?: string
) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  const userId = session.id

  try {
    const ids = Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds]

    // 1. Create Invoice
    const invoiceRes = await query<{ id: number; invoice_number: number }>(
      `INSERT INTO sales_invoices (
          customer_id, date, due_date, status, total_ht, total_tva, total_ttc, notes, created_by, warehouse_id
        )
        SELECT 
          customer_id,
          $4,
          $4::date + 30,
          'unpaid',
          0, -- Computed later
          0,
          0,
          'Created from Delivery Notes: ' || array_to_string(ARRAY(SELECT delivery_note_number FROM sales_delivery_notes WHERE id = ANY($1)), ', '),
          $2,
          $3
        FROM sales_delivery_notes 
        WHERE id = $1[1]
        RETURNING id, invoice_number`,
      [ids, userId, warehouse_id, date || new Date().toISOString().split('T')[0]],
    )

    const invoiceId = invoiceRes[0].id
    const invoiceNumber = invoiceRes[0].invoice_number

    // 2. Link Delivery Notes to Invoice & Mark as Invoiced
    for (const dnId of ids) {
      await query(
        `INSERT INTO document_relationships (parent_document_id, parent_document_type, child_document_id, child_document_type) VALUES ($1, 'sales_delivery_notes', $2, 'sales_invoices')`,
        [dnId, invoiceId]
      )
      await query(`UPDATE sales_delivery_notes SET invoiced = TRUE WHERE id = $1`, [dnId])
    }

    // 3. Copy Items
    await query(
      `INSERT INTO sales_invoice_items (invoice_id, product_id, qty, price, total, order_no)
       SELECT 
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

    await processNotification({
      userId: session.id,
      title: "Invoice Generated",
      message: `Invoice INV-${invoiceNumber} has been generated from delivery notes.`,
      notificationType: "SYSTEM_ALERT",
      relatedEntityType: "INVOICE",
      relatedEntityId: invoiceId,
    });

    revalidatePath("/dashboard/sales/invoices")
    return { success: true, id: invoiceId }

  } catch (error: any) {
    console.error("Error creating invoice from DN:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create invoice from delivery notes")
    return { success: false, error: message }
  }
}

export async function deleteInvoice(id: number) {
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
      SELECT 
        sdn.*,
        json_agg(
          json_build_object(
            'id', sdni.id,
            'product_id', sdni.product_id,
            'product_name', p.name,
            'qty', sdni.qty,
            'price', sdni.price,
            'total', sdni.total
          ) ORDER BY sdni.order_no
        ) as products
      FROM sales_delivery_notes sdn
      LEFT JOIN sales_delivery_note_items sdni ON sdn.id = sdni.delivery_note_id
      LEFT JOIN products p ON sdni.product_id = p.id
      WHERE sdn.status = 'validated' 
      AND sdn.invoiced = FALSE
      GROUP BY sdn.id
      ORDER BY sdn.date DESC
    `)
  } catch (error) {
    return []
  }
}
