import { getFocus } from "@/lib/focus-server"
import { query, queryOne } from "@/lib/db"
import type { PurchaseInvoice, PaymentMethod } from "@/lib/types"
import { SupplierPaymentForm } from "../payment-form"
import PageHeader from "@/components/layout/PageHeader"

interface LocalInvoiceOption extends PurchaseInvoice {
  supplier_name: string
}

async function getUnpaidInvoices(): Promise<LocalInvoiceOption[]> {
  return await query<LocalInvoiceOption>(`
    SELECT
      si.*,
      s.name as supplier_name
    FROM purchase_invoices si
    JOIN suppliers s ON si.supplier_id = s.id
    WHERE si.status != 'paid' AND si.total_ttc > si.amount_paid
    ORDER BY si.created_at DESC
  `)
}

async function getPaymentMethods(): Promise<PaymentMethod[]> {
  return ['cash', 'card', 'bank', 'cheque', 'LCN']
}

export default async function NewSupplierPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string }>
}) {
  const { invoice: preselectedInvoice } = await searchParams

  // Focus mode: the focused supplier is preselected.
  const focus = await getFocus()
  let focusedSupplier: { id: string; name: string } | null = null
  if (focus?.kind === "supplier") {
    const row = await queryOne<{ id: string; name: string }>(
      `SELECT id, name FROM suppliers WHERE id = $1`,
      [focus.id],
    )
    focusedSupplier = row ?? null
  }

  const [invoices, paymentMethods] = await Promise.all([getUnpaidInvoices(), getPaymentMethods()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Supplier Payment" description="Record a payment for a supplier invoice." />
      <SupplierPaymentForm
        invoices={invoices}
        paymentMethods={paymentMethods}
        preselectedInvoiceId={preselectedInvoice || undefined}
        defaultSupplierId={focusedSupplier?.id ?? null}
        defaultSupplierName={focusedSupplier?.name ?? null}
      />
    </div>
  )
}
