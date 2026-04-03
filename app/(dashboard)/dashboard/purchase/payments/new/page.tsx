import { query } from "@/lib/db"
import type { PurchaseInvoice, PaymentMethod } from "@/lib/types"
import { SupplierPaymentForm } from "../payment-form"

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
  return ['cash', 'card', 'bank', 'cheque']
}

export default async function NewSupplierPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string }>
}) {
  const { invoice: preselectedInvoice } = await searchParams
  const [invoices, paymentMethods] = await Promise.all([getUnpaidInvoices(), getPaymentMethods()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Enregistrer un paiement</h1>
        <p className="text-muted-foreground">Enregistrer un paiement pour une facture fournisseur</p>
      </div>
      <SupplierPaymentForm
        invoices={invoices}
        paymentMethods={paymentMethods}
        preselectedInvoiceId={preselectedInvoice}
      />
    </div>
  )
}
