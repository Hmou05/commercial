import { query } from "@/lib/db"
import type { PurchaseInvoice, PaymentMethod } from "@/lib/types"
import { SupplierPaymentForm } from "../payment-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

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
    LEFT JOIN supplier_payments sp ON si.id = sp.invoice_id
    WHERE si.status != 'paid'
    GROUP BY si.id, s.name
    HAVING si.total_ttc > COALESCE(SUM(sp.amount), 0)
    ORDER BY si.created_at DESC
  `)
}

async function getPaymentMethods(): Promise<PaymentMethod[]> {
  return ['cash', 'card', 'bank', 'cheque', 'lcn']
}

export default async function NewSupplierPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string }>
}) {
  const session = await requirePermission("manage_payments")
  const { invoice: preselectedInvoice } = await searchParams
  const [invoices, paymentMethods] = await Promise.all([getUnpaidInvoices(), getPaymentMethods()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Supplier Payment" description="Record a payment for a supplier invoice." />
      <SupplierPaymentForm
        invoices={invoices}
        paymentMethods={paymentMethods}
        preselectedInvoiceId={preselectedInvoice ? parseInt(preselectedInvoice, 10) : undefined}
      />
    </div>
  )
}
