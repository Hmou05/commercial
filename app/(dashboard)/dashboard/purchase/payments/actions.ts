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
  const chequeDate = (formData.get("cheque_date") as string) || null
  const claimingDate = (formData.get("claiming_date") as string) || null
  const chequeStatus = (formData.get("cheque_status") as string) || null

  if (!invoice_id || !method_val || isNaN(amount) || amount <= 0) {
    return { success: false, error: "Données de paiement incomplètes" }
  }

  const method = method_val.toLowerCase() as any

  try {
    // Get supplier_id and balance from invoice
    const invoice = await queryOne<{ supplier_id: number; total_ttc: number; amount_paid: number }>(
      `SELECT supplier_id, total_ttc, amount_paid FROM purchase_invoices WHERE id = $1`,
      [invoice_id],
    )
    if (!invoice) {
      return { success: false, error: "Facture non trouvée" }
    }

    const balance = invoice.total_ttc - invoice.amount_paid
    if (amount > balance) {
      return { success: false, error: "Le montant du paiement dépasse le solde de la facture" }
    }

    // Create payment
    await query(
      `
      INSERT INTO supplier_payments (invoice_id, method, amount, notes, cheque_date, claiming_date, cheque_status, created_at, created_by, updated_by, updated_at)
      VALUES ($1, $2::payment_method, $3, $4, $5::date, $6::date, $7::cheque_status, NOW(), $8, $8, NOW())
    `,
      [invoice_id, method, amount, notes, chequeDate, claimingDate, chequeStatus, session.id],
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
  const chequeDate = (formData.get("cheque_date") as string) || null
  const claimingDate = (formData.get("claiming_date") as string) || null
  const chequeStatus = (formData.get("cheque_status") as string) || null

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
          cheque_date = $6::date,
          claiming_date = $7::date,
          cheque_status = $8::cheque_status,
          updated_by = $9,
          updated_at = NOW()
      WHERE id = $1
      `,
      [id, method, amount, notes, dateStr || null, chequeDate, claimingDate, chequeStatus, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Update supplier payment error:", error)
    return { success: false, error: "Échec de la mise à jour du paiement" }
  }
}
