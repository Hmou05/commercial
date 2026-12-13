import { query } from "@/lib/db"
import { PaymentMethodsClient } from "./payment-methods-client"
import PageHeader from "@/components/layout/PageHeader"


export default async function PaymentMethodsPage() {
  const methods = await query(`SELECT * FROM payment_methods ORDER BY id ASC`)

  return (
    <div className="space-y-6">
      <PageHeader title="Moyens de paiement" description="Configurez les moyens de paiement acceptés." />
      <PaymentMethodsClient initialMethods={methods} />
    </div>
  )
}
