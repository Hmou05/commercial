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

// Shared guard for delivery notes whose lines were imported from purchase
// orders: the linked orders must exist and belong to the same supplier.
// Returns an error message, or null when the ids can be linked.
async function validateSourceOrders(orderIds: string[], supplierId: string | undefined): Promise<string | null> {
  const orders = await query<{ id: string; supplier_id: string }>(
    `SELECT id, supplier_id FROM purchase_orders WHERE id = ANY($1::uuid[])`,
    [orderIds],
  )

  if (orders.length !== orderIds.length) {
    return "Une des commandes sÃ©lectionnÃ©es est introuvable."
  }

  if (supplierId && orders.some((o) => o.supplier_id !== supplierId)) {
    return "Une commande ne peut Ãªtre liÃ©e qu'Ã  un bon de rÃ©ception du mÃªme fournisseur."
  }

  return null
}

async function linkSourceOrders(orderIds: string[], deliveryNoteId: string) {
  for (const orderId of orderIds) {
    await query(
      `INSERT INTO document_relationships
       (parent_document_type, parent_document_id, child_document_type, child_document_id)
       VALUES ('purchase_orders', $1, 'purchase_delivery_notes', $2)`,
      [orderId, deliveryNoteId],
    )
  }
}

export async function getPurchaseOrderLines(orderIds: string[]) {
  const session = await getSession()
  if (!session) {
    return { success: false as const, error: "Unauthorized" }
  }

  const ids = (orderIds || []).filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
  if (ids.length === 0) {
    return { success: false as const, error: "Aucune commande sÃ©lectionnÃ©e" }
  }

  try {
    const orders = await query<{ id: string; supplier_id: string }>(
      `SELECT id, supplier_id FROM purchase_orders WHERE id = ANY($1::uuid[])`,
      [ids],
    )
    const lines = await query<{
      order_id: string
      product_id: string
      qty: number
      price: number
      order_no: number
    }>(
      `SELECT order_id, product_id, qty, price, order_no
       FROM purchase_order_items
       WHERE order_id = ANY($1::uuid[])
       ORDER BY order_id, order_no`,
      [ids],
    )

    return { success: true as const, orders, lines }
  } catch (error: any) {
    console.error("Error fetching purchase order lines:", error)
    return { success: false as const, error: error.message || "Failed to fetch order lines" }
  }
}

export async function createSupplierDeliveryNote(data: {
  supplier_id: string
  delivery_note_id: string // NÂ° BL Fournisseur
  lines: LineItem[]
  warehouse_id?: string
  date?: string
  source_order_ids?: string[]
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  let createdNoteId: string | undefined

  try {
    let warehouseId = data.warehouse_id

    if (!warehouseId) {
      const warehouse = await queryOne<{ id: string }>("SELECT id FROM warehouses LIMIT 1")
      warehouseId = warehouse?.id
    }

    if (!warehouseId) {
      return { success: false, error: "No warehouse found. Please create a warehouse first." }
    }

    const total_ht = data.lines.reduce((sum, l) => sum + l.net_amount, 0)
    const total_ttc = data.lines.reduce((sum, l) => sum + l.total_amount, 0)

    const sourceOrderIds = (data.source_order_ids || [])
      .map(String)
      .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))

    // Linked orders must exist and belong to the note's supplier.
    if (sourceOrderIds.length > 0) {
      const sourceError = await validateSourceOrders(sourceOrderIds, data.supplier_id)
      if (sourceError) {
        return { success: false, error: sourceError }
      }
    }

    await withTransaction(async () => {
      const noteResult = await query<{ id: string }>(
        `INSERT INTO purchase_delivery_notes (supplier_id, delivery_note_id, warehouse_id, date, total_ht, total_ttc, status, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'received', $7, NOW(), NOW())
         RETURNING id`,
        [data.supplier_id, data.delivery_note_id, warehouseId, data.date || new Date().toISOString(), total_ht, total_ttc, session.id],
      )

      const noteId = noteResult[0].id

      for (const line of data.lines) {
        await query(
          `INSERT INTO purchase_delivery_note_items
           (delivery_note_id, product_id, qty, price, order_no)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            noteId,
            line.product_id,
            line.qte,
            line.price,
            line.order_no,
          ],
        )
      }

      if (sourceOrderIds.length > 0) {
        await linkSourceOrders(sourceOrderIds, noteId)
      }

      createdNoteId = noteId
    })

    for (const orderId of sourceOrderIds) {
      revalidatePath(`/dashboard/purchase/orders/${orderId}`)
    }
    revalidatePath("/dashboard/purchase/orders")
    revalidatePath("/dashboard/purchase/delivery-notes")
    return { success: true, deliveryNoteId: createdNoteId }
  } catch (error: any) {
    console.error("Error creating delivery note:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create delivery note")
    return { success: false, error: message }
  }
}

export async function updateSupplierDeliveryNote(id: string, data: {
  supplier_id: string
  delivery_note_id: string
  lines: LineItem[]
  warehouse_id?: string
  date?: string
  source_order_ids?: string[]
}) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check if linked to any paid invoices
    const invoiceStatus = await query<any>(`
      SELECT i.status
      FROM purchase_invoices i
      JOIN document_relationships dr ON i.id = dr.child_document_id
      WHERE dr.parent_document_id = $1 AND dr.child_document_type = 'purchase_invoices'
    `, [id])

    const hasPaidInvoices = invoiceStatus.some((i: any) => i.status === 'paid' || i.status === 'partially_paid')

    if (hasPaidInvoices) {
      return {
        success: false,
        error: "This delivery note cannot be updated because it is linked to a paid or partially paid invoice."
      }
    }

    let warehouseId = data.warehouse_id

    if (!warehouseId) {
      const warehouse = await queryOne<{ id: string }>("SELECT id FROM warehouses LIMIT 1")
      warehouseId = warehouse?.id
    }

    if (!warehouseId) {
      return { success: false, error: "No warehouse found. Please create a warehouse first." }
    }

    const total_ht = data.lines.reduce((sum, l) => sum + l.net_amount, 0)
    const total_ttc = data.lines.reduce((sum, l) => sum + l.total_amount, 0)

    const sourceOrderIds = (data.source_order_ids || [])
      .map(String)
      .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))

    // Linked orders must exist and belong to the note's supplier.
    if (sourceOrderIds.length > 0) {
      const sourceError = await validateSourceOrders(sourceOrderIds, data.supplier_id)
      if (sourceError) {
        return { success: false, error: sourceError }
      }
    }

    await withTransaction(async () => {
      await query(
        `UPDATE purchase_delivery_notes
         SET supplier_id = $1, delivery_note_id = $2, warehouse_id = $3, date = $4, total_ht = $5, total_ttc = $6, updated_at = NOW()
         WHERE id = $7`,
        [data.supplier_id, data.delivery_note_id, warehouseId, data.date || new Date().toISOString(), total_ht, total_ttc, id],
      )

      // Delete old items
      await query(`DELETE FROM purchase_delivery_note_items WHERE delivery_note_id = $1`, [id])

      for (const line of data.lines) {
        await query(
          `INSERT INTO purchase_delivery_note_items
           (delivery_note_id, product_id, qty, price, order_no)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            id,
            line.product_id,
            line.qte,
            line.price,
            line.order_no,
          ],
        )
      }

      // The client sends the full set of source orders (existing + newly
      // imported), so rewriting the links wholesale is safe.
      await query(
        `DELETE FROM document_relationships
         WHERE parent_document_type = 'purchase_orders'
           AND child_document_type = 'purchase_delivery_notes'
           AND child_document_id = $1`,
        [id],
      )
      if (sourceOrderIds.length > 0) {
        await linkSourceOrders(sourceOrderIds, id)
      }
    })

    for (const orderId of sourceOrderIds) {
      revalidatePath(`/dashboard/purchase/orders/${orderId}`)
    }
    revalidatePath("/dashboard/purchase/orders")
    revalidatePath("/dashboard/purchase/delivery-notes")
    revalidatePath(`/dashboard/purchase/delivery-notes/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error updating supplier delivery note:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to update delivery note")
    return { success: false, error: message }
  }
}

export async function deleteSupplierDeliveryNote(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // Check if linked to an invoice
    const relations = await query(
      `SELECT id FROM document_relationships 
       WHERE parent_document_id = $1 AND child_document_type = 'purchase_invoices'`,
      [id]
    )

    if (relations.length > 0) {
      return {
        success: false,
        error: "This delivery note cannot be deleted because it is linked to a supplier invoice. Please delete the invoice first."
      }
    }

    // Check if a return was created from this reception
    const linkedReturns = await query(
      `SELECT id FROM document_relationships
       WHERE parent_document_id = $1 AND parent_document_type = 'purchase_delivery_notes'
         AND child_document_type = 'purchase_returns'`,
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
      // header row and reverse the stock a received delivery note had applied.
      await query(`DELETE FROM purchase_delivery_note_items WHERE delivery_note_id = $1`, [id])
      await query(
        `DELETE FROM purchase_delivery_notes
         WHERE id = $1`,
        [id],
      )

      // Release the source orders (imported lines) so they can be linked to a
      // new delivery note again.
      await query(
        `DELETE FROM document_relationships
         WHERE child_document_id = $1
           AND child_document_type = 'purchase_delivery_notes'
           AND parent_document_type = 'purchase_orders'`,
        [id],
      )
    })

    revalidatePath("/dashboard/purchase/delivery-notes")
    revalidatePath("/dashboard/purchase/orders")
    return { success: true }
  } catch (error) {
    console.error("Delete supplier delivery note error:", error)
    // Surface database messages (e.g. "Insufficient stock: ..." from the
    // deferred stock trigger) instead of swallowing them.
    const message = error instanceof Error ? error.message : "Failed to delete delivery note"
    return { success: false, error: message || "Failed to delete delivery note" }
  }
}

export async function updateSupplierDeliveryNoteStatus(id: string, status: 'pending' | 'received') {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE purchase_delivery_notes 
       SET status = $1, updated_by = $2, updated_at = NOW()
       WHERE id = $3`,
      [status, session.id, id],
    )

    revalidatePath("/dashboard/purchase/delivery-notes")
    revalidatePath(`/dashboard/purchase/delivery-notes/${id}`)
    return { success: true }
  } catch (error: any) {
    console.error("Update supplier delivery note status error:", error)
    const message = error.message?.includes("Cannot revert") || error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : "Failed to update delivery note status"
    return { success: false, error: message }
  }
}
export async function createSupplierDeliveryNoteFromPO(orderIds: string | string[], delivery_note_id: string, warehouse_id?: string, date?: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const ids = Array.isArray(orderIds) ? orderIds : [orderIds]
  if (ids.length === 0) return { success: false, error: "No orders selected" }

  let createdNoteId: string | undefined

  try {
    const orders = await query<any>(
      `SELECT 
        po.*,
        json_agg(
          json_build_object(
            'id', poi.id,
            'product_id', poi.product_id,
            'qty', poi.qty,
            'price', poi.price,
            'tax_rate', t.rate,
            'total_ht', (poi.qty * poi.price),
            'total_ttc', (poi.qty * poi.price * (1 + COALESCE(t.rate, 0)/100)),
            'order_no', poi.order_no
          ) ORDER BY poi.order_no
        ) as products
      FROM purchase_orders po
      LEFT JOIN purchase_order_items poi ON po.id = poi.order_id
      LEFT JOIN products p ON poi.product_id = p.id
      LEFT JOIN tax t ON p.tax_id = t.id
      WHERE po.id = ANY($1)
      GROUP BY po.id`,
      [ids],
    )

    if (!orders.length) {
      throw new Error("Orders not found")
    }

    const supplierId = orders[0].supplier_id

    let productsToAdd: any[] = []
    for (const order of orders) {
      productsToAdd = [...productsToAdd, ...(order.products || [])]
    }

    if (productsToAdd.length === 0) {
      return { success: false, error: "No products found to add" }
    }

    let warehouseId = warehouse_id
    if (!warehouseId) {
      const warehouse = await queryOne<{ id: string }>("SELECT id FROM warehouses LIMIT 1")
      warehouseId = warehouse?.id
    }

    if (!warehouseId) {
      return { success: false, error: "No warehouse found" }
    }

    const total_ht = productsToAdd.reduce((sum, p) => sum + Number(p.total_ht), 0)
    const total_ttc = productsToAdd.reduce((sum, p) => sum + Number(p.total_ttc), 0)

    await withTransaction(async () => {
      const noteResult = await query<{ id: string }>(
        `INSERT INTO purchase_delivery_notes (supplier_id, delivery_note_id, warehouse_id, date, total_ht, total_ttc, status, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'received', $7, NOW(), NOW())
         RETURNING id`,
        [supplierId, delivery_note_id, warehouseId, date || new Date().toISOString(), total_ht, total_ttc, session.id],
      )

      const noteId = noteResult[0].id

      for (let i = 0; i < productsToAdd.length; i++) {
        const product = productsToAdd[i]
        await query(
          `INSERT INTO purchase_delivery_note_items
           (delivery_note_id, product_id, qty, price, order_no)
           VALUES ($1, $2, $3, $4, $5)`,
          [noteId, product.product_id, product.qty, product.price, i + 1],
        )
      }

      // Create relationships
      for (const orderId of ids) {
        await query(
          `INSERT INTO document_relationships
           (parent_document_type, parent_document_id, child_document_type, child_document_id)
           VALUES ('purchase_orders', $1, 'purchase_delivery_notes', $2)`,
          [orderId, noteId]
        )
      }
      createdNoteId = noteId
    })

    revalidatePath("/dashboard/purchase/delivery-notes")
    return { success: true, deliveryNoteId: createdNoteId }
  } catch (error: any) {
    console.error("Error creating supplier delivery note from orders:", error)
    const message = error.message?.includes("Insufficient stock")
      ? error.message.replace("Database query error: ", "")
      : (error.message || "Failed to create delivery note from orders")
    return { success: false, error: message }
  }
}
