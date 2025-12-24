"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { checkAndUpdatePaidStatus } from "@/lib/document-status-manager"

export async function createPayment(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const invoice_id = formData.get("invoice_id") as string
  const method = (formData.get("payment_method_id") as string).toLowerCase() as any
  const amount = Number.parseFloat(formData.get("amount") as string)
  const notes = (formData.get("description") as string) || null

  try {
    // Get customer_id from invoice
    const invoice = await queryOne<{ customer_id: string }>(`SELECT customer_id FROM sales_invoices WHERE id = $1`, [invoice_id])
    if (!invoice) {
      return { success: false, error: "Invoice not found" }
    }

    // Create payment
    await query(
      `
      INSERT INTO customer_payments (invoice_id, method, amount, notes)
      VALUES ($1, $2, $3, $4)
    `,
      [invoice_id, method, amount, notes],
    )

    // Update amount_paid on invoice
    await query(
      `
      UPDATE sales_invoices 
      SET amount_paid = amount_paid + $1, updated_at = NOW() 
      WHERE id = $2
    `,
      [amount, invoice_id],
    )

    // Update status if needed
    await checkAndUpdatePaidStatus(invoice_id, "sales")

    return { success: true }
  } catch (error) {
    console.error("Create payment error:", error)
    return { success: false, error: "Failed to record payment" }
  }
}
