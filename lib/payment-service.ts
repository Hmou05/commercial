import { query, withTransaction } from "./db"
import { paymentMethod } from "@/drizzle/schema"

// Generic payment engine for both sides of the ledger. Payments are made
// against one or several invoices of the same party: the amount is spread
// FIFO (oldest invoice first) across the selected invoices, and every
// allocation write keeps each invoice's amount_paid/status in sync via the
// trg_update_*_invoice_status triggers on the allocation tables.

export interface PaymentSideConfig {
  invoiceTable: "sales_invoices" | "purchase_invoices"
  paymentsTable: "customer_payments" | "supplier_payments"
  allocationsTable: "customer_payment_allocations" | "supplier_payment_allocations"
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
  allocationsTable: "customer_payment_allocations",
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
  allocationsTable: "supplier_payment_allocations",
  texts: {
    createFailed: "Échec de l'enregistrement du paiement",
    updateFailed: "Échec de la mise à jour du paiement",
    deleteFailed: "Échec de la suppression du paiement",
    invoiceNotFound: "Facture non trouvée",
  },
}

interface InvoiceBalance {
  id: string
  total_ttc: number
  amount_paid: number
}

// Rounds to cents: payments settle at cent precision, an input with more
// than 2 decimals is accepted as its toFixed(2) rounding, not rejected.
function cents(n: number): number {
  return Number(n.toFixed(2))
}

// Spreads `amount` FIFO over the invoices (already ordered oldest-first),
// where each invoice can absorb up to `availableOf(inv)`. Returns the
// allocations. Called with pre-checked capacity; leftover stays unallocated
// only if callers allow it — both call sites cap the amount beforehand.
function allocateFifo<T extends InvoiceBalance>(
  invoices: T[],
  amount: number,
  availableOf: (inv: T) => number,
): Array<{ invoice_id: string; amount: number }> {
  let remaining = amount
  const allocations: Array<{ invoice_id: string; amount: number }> = []
  for (const inv of invoices) {
    if (remaining <= 0) break
    const take = Math.min(availableOf(inv), remaining)
    if (take <= 0) continue
    allocations.push({ invoice_id: inv.id, amount: take })
    remaining = cents(remaining - take)
  }
  return allocations
}

// The payment_method enum stores its values verbatim ('cash', 'card', 'bank',
// 'cheque' lowercase but 'LCN' uppercase), so map the incoming value to the
// schema's own casing instead of lowercasing blindly — 'LCN' → 'lcn' fails the
// enum cast. Unknown values are rejected here, before Postgres does.
const PAYMENT_METHOD_VALUES: readonly string[] = paymentMethod.enumValues

function normalizePaymentMethod(raw: string): string | null {
  return PAYMENT_METHOD_VALUES.find((m) => m.toLowerCase() === raw.toLowerCase()) ?? null
}

export async function createPaymentFor(
  cfg: PaymentSideConfig,
  userId: string,
  formData: FormData,
): Promise<{ success: boolean; error?: string }> {
  // Invoice ids arrive as uuid strings; anything not shaped like one is noise.
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const invoiceIds = [
    ...new Set(
      formData
        .getAll("invoice_ids")
        .map((v) => String(v).trim())
        .filter((id) => UUID_RE.test(id)),
    ),
  ]
  const method_val = formData.get("payment_method_id") as string
  const amount = cents(Number.parseFloat(formData.get("amount") as string))
  const notes = (formData.get("description") as string) || null
  const chequeDate = (formData.get("cheque_date") as string) || null
  const claimingDate = (formData.get("claiming_date") as string) || null
  const method = normalizePaymentMethod(method_val)

  if (invoiceIds.length === 0) {
    return { success: false, error: "Sélectionnez au moins une facture" }
  }
  if (!method || isNaN(amount) || amount <= 0) {
    return { success: false, error: "Données de paiement incomplètes" }
  }

  // Cash is received in hand, so it is encaissé by definition — override
  // whatever was sent (the form only sends cheque fields for cheque/LCN).
  const chequeStatus = method === "cash" ? "claimed" : (formData.get("cheque_status") as string) || null

  try {
    return await withTransaction(async () => {
      // Ordered FIFO (oldest invoice first); FOR UPDATE so the balances can't
      // change between the capacity check and the writes.
      const invoices = await query<InvoiceBalance & { date: string }>(
        `SELECT id, total_ttc, amount_paid, date FROM ${cfg.invoiceTable}
         WHERE id = ANY($1::uuid[])
         ORDER BY date, id
         FOR UPDATE`,
        [invoiceIds],
      )
      if (invoices.length !== invoiceIds.length) {
        throw new Error(cfg.texts.invoiceNotFound)
      }

      const outstanding = cents(invoices.reduce((sum, inv) => sum + Math.max(0, inv.total_ttc - inv.amount_paid), 0))
      if (amount > outstanding) {
        throw new Error("Le montant dépasse le solde total des factures sélectionnées")
      }

      const allocations = allocateFifo(invoices, amount, (inv) =>
        Math.max(0, cents(inv.total_ttc - inv.amount_paid)),
      )

      const inserted = await query<{ id: string }>(
        `
        INSERT INTO ${cfg.paymentsTable} (method, amount, notes, cheque_date, claiming_date, cheque_status, created_at, created_by, updated_at)
        VALUES ($1::payment_method, $2, $3, $4::date, $5::date, $6::cheque_status, NOW(), $7, NOW())
        RETURNING id
      `,
        [method, amount, notes, chequeDate, claimingDate, chequeStatus, userId],
      )
      const paymentId = inserted[0].id

      for (const alloc of allocations) {
        // Each insert recomputes the invoice's amount_paid/status via trigger.
        await query(
          `INSERT INTO ${cfg.allocationsTable} (payment_id, invoice_id, amount) VALUES ($1, $2, $3)`,
          [paymentId, alloc.invoice_id, alloc.amount],
        )
      }

      return { success: true }
    })
  } catch (error) {
    if (error instanceof Error && /facture|Facture/.test(error.message)) {
      return { success: false, error: error.message }
    }
    console.error("Create payment error:", error)
    return { success: false, error: cfg.texts.createFailed }
  }
}

export async function deletePaymentFor(
  cfg: PaymentSideConfig,
  id: string,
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
  id: string,
  formData: FormData,
): Promise<{ success: boolean; error?: string }> {
  const method_val = formData.get("payment_method_id") as string
  const amount = cents(Number.parseFloat(formData.get("amount") as string))
  const notes = (formData.get("description") as string) || null
  const dateStr = formData.get("date") as string
  const chequeDate = (formData.get("cheque_date") as string) || null
  const claimingDate = (formData.get("claiming_date") as string) || null
  const method = normalizePaymentMethod(method_val)

  if (!method || isNaN(amount) || amount <= 0) {
    return { success: false, error: "Données de paiement incomplètes" }
  }

  // Same cash rule as createPaymentFor: the edit dialog exposes no status
  // selector for cash, so pin it to encaissé server-side.
  const chequeStatus = method === "cash" ? "claimed" : (formData.get("cheque_status") as string) || null

  try {
    return await withTransaction(async () => {
      // Keep the same invoice set (ordered FIFO by date) and re-spread the
      // new amount across it. An invoice can absorb its remaining balance
      // plus what this payment already allocated to it.
      interface AllocationRow extends InvoiceBalance {
        allocId: string
        allocated: number
        date: string
      }
      const allocs = await query<AllocationRow>(
        `SELECT a.id AS alloc_id, a.amount AS allocated, si.id, si.total_ttc, si.amount_paid, si.date
         FROM ${cfg.allocationsTable} a
         JOIN ${cfg.invoiceTable} si ON si.id = a.invoice_id
         WHERE a.payment_id = $1
         ORDER BY si.date, si.id
         FOR UPDATE OF si`,
        [id],
      )
      if (allocs.length === 0) {
        throw new Error(cfg.texts.invoiceNotFound)
      }

      const totalAvailable = cents(
        allocs.reduce((sum, a) => sum + Math.max(0, a.total_ttc - a.amount_paid + a.allocated), 0),
      )
      if (amount > totalAvailable) {
        throw new Error("Le montant dépasse le solde disponible des factures couvertes par ce paiement")
      }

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

      const allocations = allocateFifo(allocs, amount, (a) => Math.max(0, a.total_ttc - a.amount_paid + a.allocated))
      const keeps = new Set(allocations.map((x) => x.invoice_id))

      for (const alloc of allocations) {
        const row = allocs.find((a) => a.id === alloc.invoice_id)!
        // Each write recomputes the invoice's amount_paid/status via trigger.
        await query(`UPDATE ${cfg.allocationsTable} SET amount = $2 WHERE id = $1`, [row.allocId, alloc.amount])
      }
      for (const a of allocs) {
        // Invoices that no longer receive any of this payment's amount.
        if (!keeps.has(a.id)) {
          await query(`DELETE FROM ${cfg.allocationsTable} WHERE id = $1`, [a.allocId])
        }
      }

      return { success: true }
    })
  } catch (error) {
    if (error instanceof Error && /facture|Facture|dépasse/.test(error.message)) {
      return { success: false, error: error.message }
    }
    console.error("Update payment error:", error)
    return { success: false, error: cfg.texts.updateFailed }
  }
}
