import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { PaymentMethodsClient } from "./payment-methods-client"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

async function getPaymentMethods() {
  // Static methods from schema ENUM
  return [
    { id: "cash", name: "Cash" },
    { id: "card", name: "Card" },
    { id: "bank", name: "Bank Transfer" },
    { id: "cheque", name: "Cheque" },
  ]
}

export default async function PaymentMethodsPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const paymentMethods = await getPaymentMethods()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Payment Methods" description="Configure payment methods for invoices" />
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Method
        </Button>
      </div>

      <PaymentMethodsClient initialMethods={paymentMethods} />
    </div>
  )
}
