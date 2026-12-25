import { query } from "./db"
import { logAuditEntry } from "./audit-service"
import { triggerNotificationEvent, processNotification } from "./notification-service-server"

export type DocumentType =
  | "quotes"
  | "purchase_orders"
  | "sales_delivery_notes"
  | "purchase_delivery_notes"
  | "sales_invoices"
  | "purchase_invoices"

export type DocumentStatus =
  | "draft"
  | "validated"
  | "accepted"
  | "rejected"
  | "ordered"
  | "received"
  | "pending"
  | "paid"
  | "unpaid"
  | "partial"

// The only table names that may ever reach a SQL string. The route passes the
// URL's [type] segment here, so membership is checked at runtime, not just by
// the TypeScript type.
const DOCUMENT_TABLES: Record<DocumentType, string> = {
  quotes: "quotes",
  purchase_orders: "purchase_orders",
  sales_delivery_notes: "sales_delivery_notes",
  purchase_delivery_notes: "purchase_delivery_notes",
  sales_invoices: "sales_invoices",
  purchase_invoices: "purchase_invoices",
}

export function isKnownDocumentType(value: unknown): value is DocumentType {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(DOCUMENT_TABLES, value)
}

/**
 * Update document status with validation and audit logging
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function updateDocumentStatus(
  documentType: DocumentType,
  documentId: string,
  newStatus: DocumentStatus,
  userId: string,
  ipAddress?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const table = DOCUMENT_TABLES[documentType]
    if (!table || !UUID_RE.test(documentId) || !UUID_RE.test(userId)) {
      return { success: false, error: "Unknown document type" }
    }

    // Get current status
    const current = await query(`SELECT status FROM ${table} WHERE id = $1`, [documentId])

    if (current.length === 0) {
      return { success: false, error: "Document not found" }
    }

    const oldStatus = (current[0] as any).status

    // Validate status transition (Simplified for now, as schema enums are different per table)
    const isValid = validateStatusTransition(documentType, oldStatus, newStatus)
    if (!isValid) {
      return {
        success: false,
        error: `Invalid status transition from ${oldStatus} to ${newStatus}`,
      }
    }

    // Update status
    await query(
      `UPDATE ${table} SET status = $1, updated_at = NOW(), updated_by = $2 WHERE id = $3`,
      [newStatus, userId, documentId],
    )

    // Log audit entry
    await logAuditEntry(
      documentType,
      documentId,
      "UPDATE",
      userId,
      { status: newStatus },
      { status: oldStatus },
      ipAddress,
    )

    // Trigger status-dependent actions
    await handleStatusChange(documentType, documentId, newStatus, userId)

    return { success: true }
  } catch (error) {
    console.error("Error updating document status:", error)
    return { success: false, error: "Failed to update status" }
  }
}

/**
 * Validate if a status transition is allowed
 */
function validateStatusTransition(
  documentType: DocumentType,
  currentStatus: DocumentStatus,
  newStatus: DocumentStatus,
): boolean {
  // Define valid status transitions based on schema enums
  const transitions: Record<string, Record<string, string[]>> = {
    quotes: {
      draft: ["accepted", "rejected"],
      accepted: [],
      rejected: [],
    },
    purchase_orders: {
      draft: ["ordered", "received"],
      ordered: ["received"],
      received: [],
    },
    sales_delivery_notes: {
      draft: ["validated"],
      validated: [],
    },
    purchase_delivery_notes: {
      pending: ["received"],
      received: [],
    },
    sales_invoices: {
      draft: ["unpaid", "paid", "partial"],
      unpaid: ["paid", "partial"],
      partial: ["paid"],
      paid: [],
    },
    purchase_invoices: {
      unpaid: ["paid", "partial"],
      partial: ["paid"],
      paid: [],
    },
  }

  const validNext = transitions[documentType]?.[currentStatus]
  return validNext ? validNext.includes(newStatus) : true // Default to true if not specified
}

/**
 * Handle side effects of status changes
 */
async function handleStatusChange(
  documentType: DocumentType,
  documentId: string,
  newStatus: DocumentStatus,
  userId: string,
): Promise<void> {
  try {
    // Notify on quote acceptance
    if (documentType === "quotes" && newStatus === "accepted") {
      const q = await query<{ quote_number: number }>(`SELECT quote_number FROM quotes WHERE id = $1`, [documentId])
      if (q.length > 0) {
        await processNotification({
           userId,
           title: "Quote Accepted",
           message: `Quote ${q[0].quote_number} has been accepted`,
           notificationType: "QUOTE",
           relatedEntityType: "quotes",
           relatedEntityId: documentId,
           priority: "MEDIUM"
        })
      }
    } 
    // Notify on order conformation
    else if (documentType === "purchase_orders" && newStatus === "ordered") {
      const q = await query<{ order_number: string | number }>(`SELECT order_number FROM purchase_orders WHERE id = $1`, [documentId])
      if (q.length > 0) {
        await triggerNotificationEvent(userId, "ORDER_CONFIRMED", [q[0].order_number.toString()], {
          relatedEntityType: "purchase_orders",
          relatedEntityId: documentId,
        })
      }
    }
  } catch (error) {
    console.error("Error handling status change:", error)
  }
}

/**
 * Get status history for a document
 */
export async function getDocumentStatusHistory(
  documentType: DocumentType,
  documentId: string,
): Promise<
  Array<{
    status: string
    changed_at: string
    changed_by_name: string
  }>
> {
  try {
    const history = await query(
      `
      SELECT 
        (new_values->>'status') as status,
        al.created_at as changed_at,
        u.username as changed_by_name
      FROM audit_logs al
      JOIN appuser u ON al.changed_by = u.id
      WHERE al.table_name = $1
        AND al.record_id = $2
        AND al.operation = 'UPDATE'
        AND al.new_values ? 'status'
      ORDER BY al.created_at DESC
      `,
      [documentType, documentId],
    )

    return (history as any[]) || []
  } catch (error) {
    console.error("Error fetching status history:", error)
    return []
  }
}

/**
 * Auto-update invoice statuses based on due dates (called by cron)
 */
export async function updateOverdueInvoices(): Promise<number> {
  try {
    // In new schema, status for invoices is 'unpaid' / 'paid' / 'partial'
    // We don't have 'overdue' in the enum, so we might just flag them logic-wise in UI
    return 0
  } catch (error) {
    console.error("Error updating overdue invoices:", error)
    return 0
  }
}

/**
 * Auto-update invoice status to paid when fully paid
 */
export async function checkAndUpdatePaidStatus(invoiceId: string, invoiceType: "sales" | "purchase"): Promise<void> {
  try {
    const tableName = invoiceType === "sales" ? "sales_invoices" : "purchase_invoices"
    const paymentTable = invoiceType === "sales" ? "customer_payments" : "supplier_payments"
    // In schema.sql, amount_paid is stored in the invoice table

    // Check if invoice is fully paid
    const result = await query(
      `
      SELECT 
        total_ttc,
        amount_paid,
        created_by,
        partner_name
      FROM ${tableName}
      WHERE id = $1
      `,
      [invoiceId],
    )

    if (result.length > 0) {
      const { total_ttc, amount_paid, created_by, partner_name } = result[0] as any

      if (amount_paid >= total_ttc) {
        // Mark as paid
        await query(
          `
          UPDATE ${tableName}
          SET status = 'paid', updated_at = NOW()
          WHERE id = $1
          `,
          [invoiceId],
        )

        console.log(`Invoice ${invoiceId} marked as paid`)
        
        if (created_by && invoiceType === "sales") {
           await triggerNotificationEvent(
             created_by,
             "PAYMENT_RECEIVED", 
             [amount_paid, partner_name],
             {
               relatedEntityType: tableName,
               relatedEntityId: invoiceId,
             }
           )
        }
      } else if (amount_paid > 0) {
        await query(
          `
          UPDATE ${tableName}
          SET status = 'partial', updated_at = NOW()
          WHERE id = $1
          `,
          [invoiceId],
        )
      }
    }
  } catch (error) {
    console.error("Error checking paid status:", error)
  }
}
