"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { InventoryHealthChart, StockByWarehouseChart } from "./analytics-charts"

interface AnalyticsStockProps {
    inventoryMetrics: {
        totalProducts: number
        lowStockCount: number
        outOfStockCount: number
    }
    stockByWarehouse: Array<{
        warehouse_name: string
        value: number
        productCount: number
    }>
}

export function AnalyticsStock({ inventoryMetrics, stockByWarehouse }: AnalyticsStockProps) {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Santé du stock</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <InventoryHealthChart metrics={inventoryMetrics} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Stock — indicateurs</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center pb-2 border-b">
                                <span className="text-sm text-muted-foreground">Total produits</span>
                                <span className="font-semibold">{inventoryMetrics.totalProducts}</span>
                            </div>
                            <div className="flex justify-between items-center pb-2 border-b">
                                <span className="text-sm text-muted-foreground">Articles en stock faible</span>
                                <span className="font-semibold text-yellow-600">{inventoryMetrics.lowStockCount}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">En rupture</span>
                                <span className="font-semibold text-red-600">{inventoryMetrics.outOfStockCount}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Valeur du stock par entrepôt</CardTitle>
                </CardHeader>
                <CardContent>
                    {stockByWarehouse.length > 0 ? (
                        <StockByWarehouseChart data={stockByWarehouse} />
                    ) : (
                        <p className="py-10 text-center text-sm text-muted-foreground">
                            Aucun stock enregistré.
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
