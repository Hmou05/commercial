import { query } from "@/lib/db"
import type { SalesInvoice, PaymentMethod } from "@/lib/types"
import { PaymentForm } from "../payment-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface LocalInvoiceOption extends SalesInvoice {
  customer_name: string
}

async function getUnpaidInvoices(): Promise<LocalInvoiceOption[]> {
  return await query<LocalInvoiceOption>(`
    SELECT 
      si.*,
      c.name as customer_name
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.id
    LEFT JOIN customer_payments sp ON si.id = sp.invoice_id
    WHERE si.status != 'paid'
    GROUP BY si.id, c.name
    HAVING si.total_ttc > COALESCE(SUM(sp.amount), 0)
    ORDER BY si.created_at DESC
  `)
}

async function getPaymentMethods(): Promise<PaymentMethod[]> {
  return ['cash', 'card', 'bank', 'cheque', 'lcn']
}

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string }>
}) {
  const session = await requirePermission("manage_payments")
  const { invoice } = await searchParams
  const preselectedInvoiceId = invoice ? Number(invoice) : undefined
  const [invoices, paymentMethods] = await Promise.all([getUnpaidInvoices(), getPaymentMethods()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Payment" description="Record a payment for a customer invoice" />
      <PaymentForm invoices={invoices} paymentMethods={paymentMethods} preselectedInvoiceId={preselectedInvoiceId} />
    </div>
  )
}
