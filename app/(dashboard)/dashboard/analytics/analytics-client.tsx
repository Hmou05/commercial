"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AnalyticsOverview } from "./analytics-overview"
import { AnalyticsSales } from "./analytics-sales"
import { AnalyticsFinance } from "./analytics-finance"
import { AnalyticsStock } from "./analytics-stock"
import type { AgingBucket, ExpenseData, SalesData, TopCustomer, TopProduct } from "./queries"
import type { WarehouseStock } from "./queries"
import type { ForecastMonth } from "../finance/payments-report/actions"

// Inflow-only rows built in page.tsx from the report's method breakdown.
type MethodAmount = { method: string; amount: number; count: number }

interface AnalyticsClientProps {
    salesMetrics: {
        totalRevenue: number
        totalInvoices: number
        averageInvoiceValue: number
        paidAmount: number
        outstandingAmount: number
    }
    purchasingMetrics: {
        totalExpenses: number
        totalPurchaseOrders: number
        averagePurchaseValue: number
        paidAmount: number
        outstandingAmount: number
    }
    inventoryMetrics: {
        totalStockValue: number
        totalProducts: number
        lowStockCount: number
        outOfStockCount: number
    }
    topProducts: TopProduct[]
    topCustomers: TopCustomer[]
    salesOverTime: SalesData[]
    purchasesOverTime: ExpenseData[]
    aging: AgingBucket[]
    methodBreakdown: MethodAmount[]
    monthlyBalance: ForecastMonth[]
    accountBalance: number
    stockByWarehouse: WarehouseStock[]
}

export function AnalyticsClient(props: AnalyticsClientProps) {
    const profitMargin = props.salesMetrics.totalRevenue - props.purchasingMetrics.totalExpenses
    const profitMarginPercent =
        props.salesMetrics.totalRevenue > 0 ? (profitMargin / props.salesMetrics.totalRevenue) * 100 : 0

    return (
        <Tabs defaultValue="overview">
            <TabsList className="h-10 w-fit">
                <TabsTrigger value="overview">Vue d&apos;ensemble</TabsTrigger>
                <TabsTrigger value="sales">Ventes</TabsTrigger>
                <TabsTrigger value="finance">Finance</TabsTrigger>
                <TabsTrigger value="stock">Stock</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4">
                <AnalyticsOverview
                    salesMetrics={props.salesMetrics}
                    purchasingMetrics={props.purchasingMetrics}
                    inventoryMetrics={props.inventoryMetrics}
                    salesOverTime={props.salesOverTime}
                    purchasesOverTime={props.purchasesOverTime}
                    profitMargin={profitMargin}
                    profitMarginPercent={profitMarginPercent}
                />
            </TabsContent>

            <TabsContent value="sales" className="mt-4">
                <AnalyticsSales
                    salesMetrics={props.salesMetrics}
                    salesOverTime={props.salesOverTime}
                    topProducts={props.topProducts}
                    topCustomers={props.topCustomers}
                />
            </TabsContent>

            <TabsContent value="finance" className="mt-4">
                <AnalyticsFinance
                    salesMetrics={props.salesMetrics}
                    purchasingMetrics={props.purchasingMetrics}
                    aging={props.aging}
                    methodBreakdown={props.methodBreakdown}
                    monthlyBalance={props.monthlyBalance}
                    accountBalance={props.accountBalance}
                />
            </TabsContent>

            <TabsContent value="stock" className="mt-4">
                <AnalyticsStock
                    inventoryMetrics={props.inventoryMetrics}
                    stockByWarehouse={props.stockByWarehouse}
                />
            </TabsContent>
        </Tabs>
    )
}
