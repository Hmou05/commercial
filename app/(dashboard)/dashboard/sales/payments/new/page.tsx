import { query } from "@/lib/db"
import type { SalesInvoice, PaymentMethod } from "@/lib/types"
import { PaymentForm } from "../payment-form"
import PageHeader from "@/components/layout/PageHeader"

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
    WHERE si.status != 'paid' AND si.total_ttc > si.amount_paid
    ORDER BY si.created_at DESC
  `)
}

async function getPaymentMethods(): Promise<PaymentMethod[]> {
  return ['cash', 'card', 'bank', 'cheque', 'LCN']
}

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string }>
}) {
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
