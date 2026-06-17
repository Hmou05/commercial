import { getPaymentsReportData, getCashFlowForecast, getAccountBalance } from "./actions"
import { PaymentsReportClient } from "./payments-report-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

export default async function PaymentsReportPage() {
  const session = await requirePermission("manage_payments")
  const today = new Date()
  const from = new Date(today.getFullYear(), 0, 1).toISOString()
  const to = new Date(today.getFullYear(), 11, 31).toISOString()

  const [reportData, forecast, accountBalance] = await Promise.all([
    getPaymentsReportData("monthly", from, to),
    getCashFlowForecast(),
    getAccountBalance(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapport Paiements"
        description="Analyse des paiements et prévision de trésorerie"
      />
      <PaymentsReportClient
        initialReport={reportData}
        initialForecast={forecast}
        initialBalance={accountBalance}
      />
    </div>
  )
}
