"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createSupplierPayment(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const invoice_id = formData.get("invoice_id") as string
  const method = (formData.get("payment_method_id") as string).toLowerCase() as any
  const amount = Number.parseFloat(formData.get("amount") as string)
  const notes = (formData.get("description") as string) || null

  try {
    // Get supplier_id from invoice
    const invoice = await queryOne<{ supplier_id: string }>(`SELECT supplier_id FROM purchase_invoices WHERE id = $1`, [invoice_id])
    if (!invoice) {
      return { success: false, error: "Invoice not found" }
    }

    // Create payment
    await query(
      `
      INSERT INTO supplier_payments (invoice_id, method, amount, notes, created_at, created_by)
      VALUES ($1, $2, $3, $4, NOW(), $5)
    `,
      [invoice_id, method, amount, notes, session.id],
    )

    // Note: The database trigger 'trg_supplier_payment_status' will automatically:
    // 1. Update purchase_invoices.amount_paid
    // 2. Update purchase_invoices.status (paid/partial/unpaid)

    return { success: true }
  } catch (error) {
    console.error("Create supplier payment error:", error)
    return { success: false, error: "Failed to record payment" }
  }
}
