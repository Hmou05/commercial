import { query } from "@/lib/db"
import type { CustomerPayment } from "@/lib/types"
import { PaymentsClient } from "./payments-client"
import PageHeader from "@/components/layout/PageHeader"

interface PaymentWithDetails extends CustomerPayment {
  customer_name: string
  payment_method_name: string
}

// The party name comes through the invoice of the first allocation; the
// allocations carry every invoice the payment touches with its share.
async function getPayments() {
  const payments = await query<PaymentWithDetails>(`
    SELECT
      cp.*,
      cp.method::text as payment_method_name,
      cp.cheque_status::text as cheque_status,
      (SELECT c.name
        FROM customer_payment_allocations a
        JOIN sales_invoices si ON si.id = a.invoice_id
        JOIN customers c ON c.id = si.customer_id
        WHERE a.payment_id = cp.id
        LIMIT 1) as customer_name,
      COALESCE(
        (SELECT json_agg(
            json_build_object('invoice_id', a.invoice_id, 'invoice_number', si.invoice_number, 'amount', a.amount)
            ORDER BY si.date, si.invoice_number)
         FROM customer_payment_allocations a
         JOIN sales_invoices si ON si.id = a.invoice_id
         WHERE a.payment_id = cp.id),
        '[]'::json) as allocations
    FROM customer_payments cp
    ORDER BY cp.created_at DESC
    `)
  return payments
}

export default async function PaymentsPage() {
  const payments = await getPayments()

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="Track payments received from customers" />
      <PaymentsClient payments={payments} />
    </div>
  )
}
