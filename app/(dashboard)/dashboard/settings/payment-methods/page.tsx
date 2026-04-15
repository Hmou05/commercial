import { query } from "@/lib/db"
import { PaymentMethodsClient } from "./payment-methods-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function PaymentMethodsPage() {
  const methods = await query(`SELECT * FROM payment_methods ORDER BY id ASC`)

  return (
    <div className="space-y-6">
      <PageHeader title="Payment Methods" description="Configure accepted payment types across your company." />
      <PaymentMethodsClient initialMethods={methods} />
    </div>
  )
}
