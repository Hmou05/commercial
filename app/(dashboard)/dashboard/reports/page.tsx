import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ReportsClient } from "./reports-client"
import {
  getSalesReport,
  getPurchaseReport,
  getInventoryReport,
  getCustomerAnalytics,
  getSupplierAnalytics,
  getPaymentMetrics,
} from "./queries"

export default async function ReportsPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const today = new Date()

  const [salesData, purchaseData, inventoryData, customerData, supplierData, paymentData] = await Promise.all([
    getSalesReport(thirtyDaysAgo, today),
    getPurchaseReport(thirtyDaysAgo, today),
    getInventoryReport(),
    getCustomerAnalytics(),
    getSupplierAnalytics(),
    getPaymentMetrics(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground">Comprehensive business metrics and analysis</p>
      </div>

      <ReportsClient
        salesData={salesData}
        purchaseData={purchaseData}
        inventoryData={inventoryData}
        customerData={customerData}
        supplierData={supplierData}
        paymentData={paymentData}
      />
    </div>
  )
}
