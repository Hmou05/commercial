"use client"

import { formatCurrency } from "@/lib/utils"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Wallet, Clock } from "lucide-react"
import { CashBalanceChart, PaymentMethodsChart } from "./analytics-charts"

interface AnalyticsFinanceProps {
    salesMetrics: {
        paidAmount: number
        outstandingAmount: number
    }
    purchasingMetrics: {
        paidAmount: number
        outstandingAmount: number
        totalPurchaseOrders: number
        averagePurchaseValue: number
    }
    aging: Array<{ label: string; amount: number; count: number }>
    methodBreakdown: Array<{ method: string; amount: number; count: number }>
    monthlyBalance: Array<{ monthShort: string; balance: number }>
    accountBalance: number
}

const agingColors = ["bg-blue-500", "bg-yellow-500", "bg-amber-500", "bg-destructive"]

export function AnalyticsFinance({
    salesMetrics,
    purchasingMetrics,
    aging,
    methodBreakdown,
    monthlyBalance,
    accountBalance,
}: AnalyticsFinanceProps) {
    const agingTotal = aging.reduce((sum, bucket) => sum + bucket.amount, 0)

    const receivableRate =
        salesMetrics.paidAmount + salesMetrics.outstandingAmount > 0
            ? (salesMetrics.paidAmount / (salesMetrics.paidAmount + salesMetrics.outstandingAmount)) * 100
            : 0

    const settlementRate =
        purchasingMetrics.paidAmount + purchasingMetrics.outstandingAmount > 0
            ? (purchasingMetrics.paidAmount / (purchasingMetrics.paidAmount + purchasingMetrics.outstandingAmount)) * 100
            : 0

    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">État des créances</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Encaissé</span>
                                <span className="font-semibold">
                                    {formatCurrency(salesMetrics.paidAmount)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">En attente</span>
                                <span className="font-semibold text-orange-600">
                                    {formatCurrency(salesMetrics.outstandingAmount)}
                                </span>
                            </div>
                            <div className="pt-2 border-t">
                                <div className="flex justify-between">
                                    <span className="text-sm font-medium">Taux de recouvrement</span>
                                    <span className="font-semibold">{receivableRate.toFixed(1)}%</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">État des dettes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Payé</span>
                                <span className="font-semibold">
                                    {formatCurrency(purchasingMetrics.paidAmount)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">En attente</span>
                                <span className="font-semibold text-red-600">
                                    {formatCurrency(purchasingMetrics.outstandingAmount)}
                                </span>
                            </div>
                            <div className="pt-2 border-t">
                                <div className="flex justify-between">
                                    <span className="text-sm font-medium">Taux de règlement</span>
                                    <span className="font-semibold">{settlementRate.toFixed(1)}%</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            Ancienneté des créances
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Répartition du non-encaissé par ancienneté de facture
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-5">
                            {aging.map((bucket, i) => (
                                <div key={bucket.label} className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold">{bucket.label}</span>
                                        <span className="font-semibold">
                                            {formatCurrency(bucket.amount)} ({bucket.count} facture{bucket.count === 1 ? "" : "s"})
                                        </span>
                                    </div>
                                    <div className="relative h-4 w-full rounded-full bg-muted overflow-hidden">
                                        <div
                                            className={cn(
                                                "absolute left-0 top-0 h-full rounded-full transition-all duration-500",
                                                agingColors[i],
                                            )}
                                            style={{
                                                width: `${agingTotal > 0 ? (bucket.amount / agingTotal) * 100 : 0}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Encaissements par moyen de paiement</CardTitle>
                        <CardDescription className="text-xs">Année en cours, toutes commandes</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {methodBreakdown.length > 0 ? (
                            <PaymentMethodsChart data={methodBreakdown} />
                        ) : (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                Aucun encaissement enregistré cette année.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Wallet className="h-4 w-4" />
                        Solde prévu — 5 mois
                    </CardTitle>
                    <CardDescription>
                        Projection basée sur les factures impayées (échéances) et les frais bancaires
                        {accountBalance > 0 && <> — Solde actuel : {accountBalance.toLocaleString("fr-FR")} DH</>}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <CashBalanceChart data={monthlyBalance} />
                </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Coût moyen par commande</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(purchasingMetrics.averagePurchaseValue)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {purchasingMetrics.totalPurchaseOrders} {purchasingMetrics.totalPurchaseOrders === 1 ? "commande" : "commandes"} au total
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
