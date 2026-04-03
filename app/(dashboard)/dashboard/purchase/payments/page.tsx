import { query } from "@/lib/db"
import type { SupplierPayment } from "@/lib/types"
import { SupplierPaymentsClient } from "./payments-client"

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
      pp.method::text as payment_method_name
    FROM supplier_payments pp
    JOIN purchase_invoices pi ON pp.invoice_id = pi.id
    JOIN suppliers s ON pi.supplier_id = s.id
    ORDER BY pp.created_at DESC
  `)
  return payments
}

export default async function SupplierPaymentsPage() {
  const payments = await getPayments()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Paiements Fournisseurs</h1>
        <p className="text-muted-foreground">Suivi des paiements effectués aux fournisseurs</p>
      </div>
      <SupplierPaymentsClient payments={payments} />
    </div>
  )
}
