"use client"

import { formatCurrency } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, TrendingUp, Package } from "lucide-react"
import { RevenueVsExpensesChart } from "./analytics-charts"

interface AnalyticsOverviewProps {
    salesMetrics: {
        totalRevenue: number
        totalInvoices: number
    }
    purchasingMetrics: {
        totalExpenses: number
        totalPurchaseOrders: number
    }
    inventoryMetrics: {
        totalStockValue: number
        totalProducts: number
    }
    salesOverTime: Array<{ month: string; revenue: number }>
    purchasesOverTime: Array<{ month: string; expenses: number }>
}

export function AnalyticsOverview({
    salesMetrics,
    purchasingMetrics,
    inventoryMetrics,
    profitMargin,
    profitMarginPercent,
    salesOverTime,
    purchasesOverTime,
}: AnalyticsOverviewProps & { profitMargin: number; profitMarginPercent: number }) {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Chiffre d&apos;affaires</CardTitle>
                        <DollarSign className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(salesMetrics.totalRevenue)}
                        </div>
                        <p className="text-xs text-muted-foreground">{salesMetrics.totalInvoices} factures</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Dépenses d&apos;achat</CardTitle>
                        <TrendingUp className="h-4 w-4 text-orange-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(purchasingMetrics.totalExpenses)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {purchasingMetrics.totalPurchaseOrders} {purchasingMetrics.totalPurchaseOrders === 1 ? "commande" : "commandes"}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Marge brute</CardTitle>
                        <TrendingUp className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(profitMargin)}
                        </div>
                        <p className={`text-xs ${profitMarginPercent >= 0 ? "text-green-600" : "text-red-600"}`}>
                            {profitMarginPercent.toFixed(1)}% de marge
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Valeur du stock</CardTitle>
                        <Package className="h-4 w-4 text-purple-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(inventoryMetrics.totalStockValue)}
                        </div>
                        <p className="text-xs text-muted-foreground">{inventoryMetrics.totalProducts} produits</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Revenus vs dépenses</CardTitle>
                </CardHeader>
                <CardContent>
                    <RevenueVsExpensesChart sales={salesOverTime} expenses={purchasesOverTime} />
                </CardContent>
            </Card>
        </div>
    )
}
