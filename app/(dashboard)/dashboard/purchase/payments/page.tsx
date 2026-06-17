import { query } from "@/lib/db"
import type { SupplierPayment } from "@/lib/types"
import { SupplierPaymentsClient } from "./payments-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface PaymentWithDetails extends SupplierPayment {
  invoice_number: number
  supplier_name: string
  payment_method_name: string
}

async function getPayments() {
  const payments = await query<PaymentWithDetails>(`
    SELECT 
      pp.*,
      pi.invoice_number,
      s.name as supplier_name,
      pp.method::text as payment_method_name,
      pp.cheque_status::text as cheque_status
    FROM supplier_payments pp
    JOIN purchase_invoices pi ON pp.invoice_id = pi.id
    JOIN suppliers s ON pi.supplier_id = s.id
    ORDER BY pp.created_at DESC
  `)
  return payments
}

export default async function SupplierPaymentsPage() {
  const session = await requirePermission("manage_payments")
  const payments = await getPayments()

  return (
    <div className="space-y-6">
      <PageHeader title="Supplier Payments" description="Manage and track payments made to suppliers for purchase invoices." />
      <SupplierPaymentsClient payments={payments} />
    </div>
  )
}
