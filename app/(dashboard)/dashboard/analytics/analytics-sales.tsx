"use client"

import { formatCurrency } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Receipt } from "lucide-react"
import { SalesTrendChart } from "./analytics-charts"

interface TopProduct {
    product_id: string
    product_name: string
    total_quantity: number
    total_revenue: number
}

interface TopCustomer {
    customer_id: string
    customer_name: string
    total_invoices: number
    total_amount: number
}

interface AnalyticsSalesProps {
    salesMetrics: {
        totalInvoices: number
        averageInvoiceValue: number
    }
    salesOverTime: Array<{ month: string; revenue: number; invoiceCount: number }>
    topProducts: TopProduct[]
    topCustomers: TopCustomer[]
}

export function AnalyticsSales({
    salesMetrics,
    salesOverTime,
    topProducts,
    topCustomers,
}: AnalyticsSalesProps) {
    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Ã‰volution du chiffre d&apos;affaires</CardTitle>
                </CardHeader>
                <CardContent>
                    <SalesTrendChart data={salesOverTime} />
                </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Panier moyen</CardTitle>
                        <Receipt className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(salesMetrics.averageInvoiceValue)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {salesMetrics.totalInvoices} factures au total
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Top 5 produits</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {topProducts.map((product) => (
                                <div key={product.product_id} className="flex items-center justify-between">
                                    <div>
                                        <p className="font-semibold text-sm">{product.product_name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {product.total_quantity} {product.total_quantity === 1 ? "unitÃ© vendue" : "unitÃ©s vendues"}
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold">
                                        {formatCurrency(product.total_revenue)}
                                    </span>
                                </div>
                            ))}
                            {topProducts.length === 0 && (
                                <p className="text-sm text-muted-foreground">Aucune vente enregistrÃ©e.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Top 5 clients</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {topCustomers.map((customer) => (
                                <div key={customer.customer_id} className="flex items-center justify-between">
                                    <div>
                                        <p className="font-semibold text-sm">{customer.customer_name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {customer.total_invoices} {customer.total_invoices === 1 ? "facture" : "factures"}
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold">
                                        {formatCurrency(customer.total_amount)}
                                    </span>
                                </div>
                            ))}
                            {topCustomers.length === 0 && (
                                <p className="text-sm text-muted-foreground">Aucun client enregistrÃ©.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
