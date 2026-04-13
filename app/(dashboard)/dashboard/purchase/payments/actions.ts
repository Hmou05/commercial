"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createSupplierPayment(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const invoice_id = Number(formData.get("invoice_id"))
  const method_val = formData.get("payment_method_id") as string
  const amount = Number.parseFloat(formData.get("amount") as string)
  const notes = (formData.get("description") as string) || null

  if (!invoice_id || !method_val || isNaN(amount)) {
    return { success: false, error: "Données de paiement incomplètes" }
  }

  const method = method_val.toLowerCase() as any

  try {
    // Get supplier_id from invoice
    const invoice = await queryOne<{ supplier_id: number }>(`SELECT supplier_id FROM purchase_invoices WHERE id = $1`, [invoice_id])
    if (!invoice) {
      return { success: false, error: "Facture non trouvée" }
    }

    // Create payment
    await query(
      `
      INSERT INTO supplier_payments (invoice_id, method, amount, notes, created_at, created_by, updated_at)
      VALUES ($1, $2::payment_method, $3, $4, NOW(), $5, NOW())
    `,
      [invoice_id, method, amount, notes, session.id],
    )

    // Note: The database trigger 'trg_supplier_payment_status' will automatically:
    // 1. Update purchase_invoices.amount_paid
    // 2. Update purchase_invoices.status (paid/partial/unpaid)

    return { success: true }
  } catch (error) {
    console.error("Create supplier payment error:", error)
    return { success: false, error: "Échec de l'enregistrement du paiement" }
  }
}

export async function deleteSupplierPayment(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query("DELETE FROM supplier_payments WHERE id = $1", [id])
    return { success: true }
  } catch (error) {
    console.error("Delete supplier payment error:", error)
    return { success: false, error: "Échec de la suppression du paiement" }
  }
}

export async function updateSupplierPayment(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const method_val = formData.get("payment_method_id") as string
  const amount = Number.parseFloat(formData.get("amount") as string)
  const notes = (formData.get("description") as string) || null
  const dateStr = formData.get("date") as string

  if (!method_val || isNaN(amount)) {
    return { success: false, error: "Données de paiement incomplètes" }
  }

  const method = method_val.toLowerCase() as any

  try {
    await query(
      `
      UPDATE supplier_payments 
      SET method = $2::payment_method, 
          amount = $3, 
          notes = $4,
          created_at = COALESCE($5::timestamp, created_at),
          updated_at = NOW()
      WHERE id = $1
      `,
      [id, method, amount, notes, dateStr || null],
    )

    return { success: true }
  } catch (error) {
    console.error("Update supplier payment error:", error)
    return { success: false, error: "Échec de la mise à jour du paiement" }
  }
}
