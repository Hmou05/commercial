import { getSession } from "@/lib/auth"
import { DashboardView } from "./dashboard-view"
import {
  getDashboardMetrics,
  getLatestInvoices,
  getLatestDeliveryNotes,
  getLatestQuotes,
  getLowStockProducts,
  getTodayStats,
  getSalesTrend,
} from "./queries"

export default async function DashboardPage() {
  const session = await getSession()

  const [metrics, invoices, deliveryNotes, quotes, lowStock, todayStats, salesTrend] = await Promise.all([
    getDashboardMetrics(),
    getLatestInvoices(),
    getLatestDeliveryNotes(),
    getLatestQuotes(),
    getLowStockProducts(),
    getTodayStats(),
    getSalesTrend(),
  ])

  return (
    <DashboardView
      userName={session?.name?.split(" ")[0] || "Utilisateur"}
      metrics={metrics}
      salesTrend={salesTrend}
      todayStats={todayStats}
      invoices={invoices}
      deliveryNotes={deliveryNotes}
      quotes={quotes}
      lowStock={lowStock}
    />
  )
}
