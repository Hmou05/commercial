"use server"

import { revalidatePath } from "next/cache"
import { query, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"
import type { InvoiceLineItem, InvoiceStatus } from "@/lib/types"
import { processNotification } from "@/lib/notification-service-server"

export async function createInvoice(data: {
  customer_id: string
  project_id?: string | null
  lines: InvoiceLineItem[]
  status?: InvoiceStatus
  due_date?: string
  date?: string
  notes?: string
  warehouse_id?: string
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  let invoiceId: string | undefined
  try {
    if (!data.lines || data.lines.length === 0) {
      return { success: false, error: "L'article ne peut pas être vide. Veuillez ajouter au moins un article." }
    }

    // Validate the lines before touching the database: quantities must be
    // strictly positive and prices cannot be negative.
    for (const line of data.lines) {
      if (
        !(Number(line.qty) > 0) ||
        !Number.isFinite(Number(line.qty)) ||
        !(Number(line.price) >= 0) ||
        !Number.isFinite(Number(line.price))
      ) {
        return { success: false, error: "Quantités et prix des articles invalides." }
      }
    }

    // Validate stock before creating the invoice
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
            const needed = line.qty * Number(comp.quantity)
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
          if (line.qty > available) {
            const productName = await query<{ name: string }>(
              `SELECT name FROM products WHERE id = $1`,
              [line.product_id],
            )
            return {
              success: false,
              error: `Stock insuffisant pour "${productName[0]?.name || "#" + line.product_id}". Requis: ${line.qty}, disponible: ${available}`,
            }
          }
        }
      }
    }

    // Totals are recomputed server-side from the same values the form displays.
    // The client may omit tax_rate (shown as 0 in the UI); matching it here on
    // purpose — an invoice must never store a different TTC than was displayed.
    const total_ht = data.lines.reduce((acc, line) => acc + line.price * line.qty, 0)
    const total_ttc = data.lines.reduce(
      (acc, line) => acc + line.price * line.qty * (1 + (Number(line.tax_rate) || 0) / 100),
      0,
    )
    const total_tva = total_ttc - total_ht

    // Header + items + notification are written atomically: any failure rolls
    // the whole document back, so orphan headers are no longer possible.
    await withTransaction(async () => {
      const result = await query<{ id: string; invoice_number: number }>(
        `INSERT INTO sales_invoices (
          customer_id,
          project_id,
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
          $10,
          $11
        ) RETURNING id, invoice_number`,
        [
          data.customer_id,
          data.project_id || null,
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

      invoiceId = result[0].id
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
    })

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
  deliveryNoteIds: string | string[],
  selectedLineItems?: string[],
  warehouse_id?: string,
  date?: string,
  project_id?: string,
) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  const userId = session.id
  let invoiceId: string | undefined

  try {
    const ids = Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds]

    await withTransaction(async () => {
      // 1. Create Invoice. A project context (from the project workspace)
      // wins over the delivery notes' own (possibly null) project link.
      const invoiceRes = await query<{ id: string; invoice_number: number }>(
        `INSERT INTO sales_invoices (
            customer_id, project_id, date, due_date, status, total_ht, total_tva, total_ttc, notes, created_by, warehouse_id
          )
          SELECT
            customer_id,
            $5,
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
        [ids, userId, warehouse_id, date || new Date().toISOString().split('T')[0], project_id || null],
      )

      invoiceId = invoiceRes[0].id
      const invoiceNumber = invoiceRes[0].invoice_number

      // 2. Link Delivery Notes to Invoice & Mark as Invoiced
      for (const dnId of ids) {
        await query(
          `INSERT INTO document_relationships (parent_document_id, parent_document_type, child_document_id, child_document_type) VALUES ($1, 'sales_delivery_notes', $2, 'sales_invoices')`,
          [dnId, invoiceId]
        )
        await query(`UPDATE sales_delivery_notes SET invoiced = TRUE WHERE id = $1`, [dnId])
      }

      // 3. Copy Items. NB: sales_delivery_note_items.total stores the line's
      // TTC amount, while sales_invoice_items.total stores HT — copying the
      // value verbatim (and applying the tax a second time in the totals) was
      // producing invoices worth 1.x times the DN. Recompute HT here.
      await query(
        `INSERT INTO sales_invoice_items (invoice_id, product_id, qty, price, total, order_no)
         SELECT
           $1,
           product_id,
           qty,
           price,
           qty * price,
           order_no
         FROM sales_delivery_note_items sdn_items
         WHERE delivery_note_id = ANY($2)`,
        [invoiceId, ids]
      )

      // 4. Update Invoice Totals server-side from the copied items — always
      // recomputed from qty × price × the product's tax rate, never from the
      // stored total column (whose semantics differ between tables).
      await query(
        `UPDATE sales_invoices
         SET
           total_ht = (
             SELECT COALESCE(SUM(sii.qty * sii.price), 0)
             FROM sales_invoice_items sii
             WHERE sii.invoice_id = $1
           ),
           total_ttc = (
             SELECT COALESCE(SUM(
               sii.qty * sii.price * (1 + COALESCE(t.rate, 0)/100)
             ), 0)
             FROM sales_invoice_items sii
             JOIN products p ON p.id = sii.product_id
             LEFT JOIN tax t ON p.tax_id = t.id
             WHERE sii.invoice_id = $1
           ),
           total_tva = (
             SELECT COALESCE(SUM(
               sii.qty * sii.price * COALESCE(t.rate, 0)/100
             ), 0)
             FROM sales_invoice_items sii
             JOIN products p ON p.id = sii.product_id
             LEFT JOIN tax t ON p.tax_id = t.id
             WHERE sii.invoice_id = $1
           )
         WHERE id = $1`,
        [invoiceId]
      )

      // 5. Record customer product prices
      const customerRows = await query<{ customer_id: string }>(
        `SELECT customer_id FROM sales_delivery_notes WHERE id = $1 LIMIT 1`,
        [ids[0]],
      )
      if (customerRows.length > 0) {
        const items = await query<{ product_id: string; price: number }>(
          `SELECT product_id, price FROM sales_invoice_items WHERE invoice_id = $1`,
          [invoiceId],
        )
        for (const item of items) {
          await query(
            `INSERT INTO customer_product_prices (customer_id, product_id, price)
             VALUES ($1, $2, $3)
             ON CONFLICT (customer_id, product_id)
             DO UPDATE SET price = $3, updated_at = NOW()`,
            [customerRows[0].customer_id, item.product_id, Number(item.price)],
          )
        }
      }

      await processNotification({
        userId: session.id,
        title: "Invoice Generated",
        message: `Invoice INV-${invoiceNumber} has been generated from delivery notes.`,
        notificationType: "SYSTEM_ALERT",
        relatedEntityType: "INVOICE",
        relatedEntityId: invoiceId,
      });
    })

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

export async function deleteInvoice(id: string) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    await withTransaction(async () => {
      // Check for payments (allocations tie payments to this invoice)
      const payments = await query("SELECT id FROM customer_payment_allocations WHERE invoice_id = $1", [id])
      if (payments.length > 0) {
        throw Object.assign(new Error("Cannot delete invoice with associated payments"), {
          friendly: "Impossible de supprimer une facture avec des paiements associés.",
        })
      }

      // Delete items and header first. While the relationships still exist,
      // the item-row trigger sees the invoice as DN-linked and does NOT
      // restore stock (the delivery note still owns the stock effect).
      await query("DELETE FROM sales_invoice_items WHERE invoice_id = $1", [id])
      await query("DELETE FROM sales_invoices WHERE id = $1", [id])

      // Release the linked delivery notes so they can be invoiced again.
      await query(
        `UPDATE sales_delivery_notes dn
         SET invoiced = FALSE
         WHERE dn.id IN (
           SELECT dr.parent_document_id
           FROM document_relationships dr
           WHERE dr.child_document_id = $1
             AND dr.child_document_type = 'sales_invoices'
             AND dr.parent_document_type = 'sales_delivery_notes'
         )`,
        [id],
      )

      // Remove the (now stale) relationship rows.
      await query(
        `DELETE FROM document_relationships
         WHERE child_document_id = $1 AND child_document_type = 'sales_invoices'`,
        [id],
      )
    })

    revalidatePath("/dashboard/sales/invoices")
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting invoice:", error)
    if (error.friendly) {
      return { success: false, error: error.friendly }
    }
    // Surface database messages (e.g. "Insufficient stock: ..." from the
    // deferred stock trigger) instead of swallowing them.
    return { success: false, error: error.message || "Failed to delete invoice" }
  }
}

export async function getCustomerProductPrices(customerId: string): Promise<Record<string, number>> {
  const session = await getSession()
  if (!session) return {}

  try {
    const rows = await query<{ product_id: string; price: number }>(
      `SELECT product_id, price FROM customer_product_prices WHERE customer_id = $1`,
      [customerId],
    )
    const map: Record<string, number> = {}
    for (const row of rows) {
      map[row.product_id] = Number(row.price)
    }
    return map
  } catch (error) {
    console.error("Error fetching customer product prices:", error)
    return {}
  }
}

export async function updateCustomerProductPrices(
  customerId: string,
  lines: { product_id: string; price: number }[],
) {
  const session = await getSession()
  if (!session) return

  try {
    await withTransaction(async () => {
      for (const line of lines) {
        await query(
          `INSERT INTO customer_product_prices (customer_id, product_id, price)
           VALUES ($1, $2, $3)
           ON CONFLICT (customer_id, product_id)
           DO UPDATE SET price = $3, updated_at = NOW()`,
          [customerId, line.product_id, line.price],
        )
      }
    })
  } catch (error) {
    console.error("Error updating customer product prices:", error)
  }
}

// Items of validated, un-invoiced delivery notes, for the "create invoice from
// delivery note" flow on /dashboard/sales/invoices/new.
export async function getDeliveryNoteItems(deliveryNoteIds: string | string[]) {
  const session = await getSession()
  if (!session) return []

  try {
    const ids = (Array.isArray(deliveryNoteIds) ? deliveryNoteIds : [deliveryNoteIds])
      .map((id) => String(id).trim())
      .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
    if (ids.length === 0) return []

    return await query(
      `
      SELECT
        sdni.id, sdni.delivery_note_id, sdni.product_id, sdni.qty, sdni.price, sdni.total, sdni.order_no,
        sdn.warehouse_id, sdn.customer_id
      FROM sales_delivery_note_items sdni
      JOIN sales_delivery_notes sdn ON sdn.id = sdni.delivery_note_id
      WHERE sdni.delivery_note_id = ANY($1::uuid[])
      ORDER BY sdn.id, sdni.order_no
    `,
      [ids],
    )
  } catch (error) {
    console.error("Error fetching delivery note items:", error)
    return []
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
