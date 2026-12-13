import { query, queryOne } from "./db"

// Generic payment engine for both sides of the ledger. The sales and
// purchase payment actions were ~90% identical copies; everything now lives
// here and the two actions files only pick a side.

export interface PaymentSideConfig {
  invoiceTable: "sales_invoices" | "purchase_invoices"
  paymentsTable: "customer_payments" | "supplier_payments"
  partyColumn: "customer_id" | "supplier_id"
  texts: {
    createFailed: string
    updateFailed: string
    deleteFailed: string
    invoiceNotFound: string
  }
}

export const salesPayments: PaymentSideConfig = {
  invoiceTable: "sales_invoices",
  paymentsTable: "customer_payments",
  partyColumn: "customer_id",
  texts: {
    createFailed: "Échec de l'enregistrement du paiement",
    updateFailed: "Échec de la mise à jour du paiement",
    deleteFailed: "Échec de la suppression du paiement",
    invoiceNotFound: "Facture non trouvée",
  },
}

export const purchasePayments: PaymentSideConfig = {
  invoiceTable: "purchase_invoices",
  paymentsTable: "supplier_payments",
  partyColumn: "supplier_id",
  texts: {
    createFailed: "Échec de l'enregistrement du paiement",
    updateFailed: "Échec de la mise à jour du paiement",
    deleteFailed: "Échec de la suppression du paiement",
    invoiceNotFound: "Facture non trouvée",
  },
}

export async function createPaymentFor(
  cfg: PaymentSideConfig,
  userId: number,
  formData: FormData,
): Promise<{ success: boolean; error?: string }> {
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

  const method = method_val.toLowerCase()

  try {
    const invoice = await queryOne<{ total_ttc: number; amount_paid: number }>(
      `SELECT total_ttc, amount_paid FROM ${cfg.invoiceTable} WHERE id = $1`,
      [invoice_id],
    )
    if (!invoice) {
      return { success: false, error: cfg.texts.invoiceNotFound }
    }

    const balance = invoice.total_ttc - invoice.amount_paid
    if (amount > balance) {
      return { success: false, error: "Le montant du paiement dépasse le solde de la facture" }
    }

    // The DB trigger trg_update_*_invoice_status keeps amount_paid/status in
    // sync on insert, update and delete of a payment row.
    await query(
      `
      INSERT INTO ${cfg.paymentsTable} (invoice_id, method, amount, notes, cheque_date, claiming_date, cheque_status, created_at, created_by, updated_at)
      VALUES ($1, $2::payment_method, $3, $4, $5::date, $6::date, $7::cheque_status, NOW(), $8, NOW())
    `,
      [invoice_id, method, amount, notes, chequeDate, claimingDate, chequeStatus, userId],
    )

    return { success: true }
  } catch (error) {
    console.error("Create payment error:", error)
    return { success: false, error: cfg.texts.createFailed }
  }
}

export async function deletePaymentFor(
  cfg: PaymentSideConfig,
  id: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    await query(`DELETE FROM ${cfg.paymentsTable} WHERE id = $1`, [id])
    return { success: true }
  } catch (error) {
    console.error("Delete payment error:", error)
    return { success: false, error: cfg.texts.deleteFailed }
  }
}

export async function updatePaymentFor(
  cfg: PaymentSideConfig,
  id: number,
  formData: FormData,
): Promise<{ success: boolean; error?: string }> {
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

  const method = method_val.toLowerCase()

  try {
    await query(
      `
      UPDATE ${cfg.paymentsTable}
      SET method = $2::payment_method,
          amount = $3,
          notes = $4,
          created_at = COALESCE($5::timestamp, created_at),
          cheque_date = $6::date,
          claiming_date = $7::date,
          cheque_status = $8::cheque_status,
          updated_at = NOW()
      WHERE id = $1
      `,
      [id, method, amount, notes, dateStr || null, chequeDate, claimingDate, chequeStatus],
    )

    return { success: true }
  } catch (error) {
    console.error("Update payment error:", error)
    return { success: false, error: cfg.texts.updateFailed }
  }
}
