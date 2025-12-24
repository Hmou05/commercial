"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { checkAndUpdatePaidStatus } from "@/lib/document-status-manager"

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
    // Create payment
    await query(
      `
      INSERT INTO supplier_payments (invoice_id, method, amount, notes, created_at, created_by)
      VALUES ($1, $2, $3, $4, NOW(), $5)
    `,
      [invoice_id, method, amount, notes, session.id],
    )

    // Update amount_paid on invoice
    await query(
      `
      UPDATE purchase_invoices 
      SET amount_paid = amount_paid + $1, updated_at = NOW() 
      WHERE id = $2
    `,
      [amount, invoice_id],
    )

    // Update status if needed
    await checkAndUpdatePaidStatus(invoice_id, "purchase")

    return { success: true }
  } catch (error) {
    console.error("Create supplier payment error:", error)
    return { success: false, error: "Failed to record payment" }
  }
}
