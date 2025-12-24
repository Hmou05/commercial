import { query } from "@/lib/db"
import type { CustomerPayment } from "@/lib/types"
import { PaymentsClient } from "./payments-client"

interface PaymentWithDetails extends CustomerPayment {
  invoice_number: number
  customer_name: string
  payment_method_name: string
}

async function getPayments() {
  const payments = await query<PaymentWithDetails>(`
    SELECT 
      sp.*,
      si.invoice_number,
      c.name as customer_name,
      sp.method::text as payment_method_name
    FROM customer_payments sp
    JOIN sales_invoices si ON sp.invoice_id = si.id
    JOIN customers c ON si.customer_id = c.id
    ORDER BY sp.created_at DESC
    `)
  return payments
}

export default async function PaymentsPage() {
  const payments = await getPayments()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Customer Payments</h1>
        <p className="text-muted-foreground">Track payments received from customers</p>
      </div>
      <PaymentsClient payments={payments} />
    </div>
  )
}
