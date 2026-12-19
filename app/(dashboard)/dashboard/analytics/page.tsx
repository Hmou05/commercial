import { getSession } from "@/lib/auth"
import { endOfYear, startOfYear } from "date-fns"
import PageHeader from "@/components/layout/PageHeader"
import { getCashFlowForecast, aggregateMonthly, getPaymentsReportData, getAccountBalance } from "../finance/payments-report/actions"
import { AnalyticsClient } from "./analytics-client"
import {
    getSalesMetrics,
    getPurchasingMetrics,
    getInventoryMetrics,
    getTopProducts,
    getTopCustomers,
    getSalesOverTime,
    getPurchasesOverTime,
    getAgingReceivables,
    getStockByWarehouse,
} from "./queries"

export default async function AnalyticsPage() {
    const session = await getSession()
    const now = new Date()
    const yearRange = { from: startOfYear(now).toISOString(), to: endOfYear(now).toISOString() }

    const [
        salesMetrics,
        purchasingMetrics,
        inventoryMetrics,
        topProducts,
        topCustomers,
        salesOverTime,
        purchasesOverTime,
        aging,
        stockByWarehouse,
    ] = await Promise.all([
        getSalesMetrics(),
        getPurchasingMetrics(),
        getInventoryMetrics(),
        getTopProducts(),
        getTopCustomers(),
        getSalesOverTime(),
        getPurchasesOverTime(),
        getAgingReceivables(),
        getStockByWarehouse(),
    ])

    const paymentsReport = await getPaymentsReportData("monthly", yearRange.from, yearRange.to)

    let monthlyBalance: Awaited<ReturnType<typeof aggregateMonthly>> = []
    let accountBalance = 0
    try {
        accountBalance = await getAccountBalance()
        monthlyBalance = await aggregateMonthly(await getCashFlowForecast())
    } catch {
        // The forecast needs per-user settings; fall back to an empty chart.
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Analytique"
                description={`Bon retour, ${session?.name || "Utilisateur"} ! Voyez d'un coup d'œil vos performances.`}
            />

            <AnalyticsClient
                salesMetrics={salesMetrics}
                purchasingMetrics={purchasingMetrics}
                inventoryMetrics={inventoryMetrics}
                topProducts={topProducts}
                topCustomers={topCustomers}
                salesOverTime={salesOverTime}
                purchasesOverTime={purchasesOverTime}
                aging={aging}
                methodBreakdown={paymentsReport.methodBreakdown
                    .filter((m) => m.inflowAmount > 0)
                    .map(({ method, inflowAmount, inflowCount }) => ({
                        method,
                        amount: inflowAmount,
                        count: inflowCount,
                    }))}
                monthlyBalance={monthlyBalance}
                accountBalance={accountBalance}
                stockByWarehouse={stockByWarehouse}
            />
        </div>
    )
}
