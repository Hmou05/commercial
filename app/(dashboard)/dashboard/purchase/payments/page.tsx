import { query } from "@/lib/db"
import type { SupplierPayment } from "@/lib/types"
import { SupplierPaymentsClient } from "./payments-client"
import PageHeader from "@/components/layout/PageHeader"

interface PaymentWithDetails extends SupplierPayment {
  supplier_name: string
  payment_method_name: string
}

// The party name comes through the invoice of the first allocation; the
// allocations carry every invoice the payment touches with its share.
async function getPayments() {
  const payments = await query<PaymentWithDetails>(`
    SELECT
      pp.*,
      pp.method::text as payment_method_name,
      pp.cheque_status::text as cheque_status,
      (SELECT s.name
        FROM supplier_payment_allocations a
        JOIN purchase_invoices pi ON pi.id = a.invoice_id
        JOIN suppliers s ON s.id = pi.supplier_id
        WHERE a.payment_id = pp.id
        LIMIT 1) as supplier_name,
      COALESCE(
        (SELECT json_agg(
            json_build_object('invoice_id', a.invoice_id, 'invoice_number', pi.invoice_number, 'amount', a.amount)
            ORDER BY pi.date, pi.invoice_number)
         FROM supplier_payment_allocations a
         JOIN purchase_invoices pi ON pi.id = a.invoice_id
         WHERE a.payment_id = pp.id),
        '[]'::json) as allocations
    FROM supplier_payments pp
    ORDER BY pp.created_at DESC
  `)
  return payments
}

export default async function SupplierPaymentsPage() {
  const payments = await getPayments()

  return (
    <div className="space-y-6">
      <PageHeader title="Supplier Payments" description="Manage and track payments made to suppliers for purchase invoices." />
      <SupplierPaymentsClient payments={payments} />
    </div>
  )
}
