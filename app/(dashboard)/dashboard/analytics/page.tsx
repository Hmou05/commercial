import { getSession } from "@/lib/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  getSalesMetrics,
  getPurchasingMetrics,
  getInventoryMetrics,
  getTopProducts,
  getTopCustomers,
  getSalesOverTime,
} from "./queries"
import { SalesTrendChart, InventoryHealthChart } from "./analytics-charts"
import { DollarSign, TrendingUp, Package } from "lucide-react"
import PageHeader from "@/components/layout/PageHeader"

export default async function AnalyticsPage() {
  const session = await getSession()
  const [salesMetrics, purchasingMetrics, inventoryMetrics, topProducts, topCustomers, salesOverTime] =
    await Promise.all([
      getSalesMetrics(),
      getPurchasingMetrics(),
      getInventoryMetrics(),
      getTopProducts(),
      getTopCustomers(),
      getSalesOverTime(),
    ])

  const profitMargin = salesMetrics.totalRevenue - purchasingMetrics.totalExpenses
  const profitMarginPercent = salesMetrics.totalRevenue > 0 ? (profitMargin / salesMetrics.totalRevenue) * 100 : 0

  return (
    <div className="space-y-6">
      <PageHeader title="Analytique" description={`Bon retour, ${session?.name || "Utilisateur"} ! Voyez d'un coup d'œil vos performances.`} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Chiffre d'affaires</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {salesMetrics.totalRevenue.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
            </div>
            <p className="text-xs text-muted-foreground">{salesMetrics.totalInvoices} factures</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Dépenses d'achat</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {purchasingMetrics.totalExpenses.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
            </div>
            <p className="text-xs text-muted-foreground">{purchasingMetrics.totalPurchaseOrders} commandes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Marge brute</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {profitMargin.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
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
              {inventoryMetrics.totalStockValue.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
            </div>
            <p className="text-xs text-muted-foreground">{inventoryMetrics.totalProducts} produits</p>
          </CardContent>
        </Card>
      </div>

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
                  {salesMetrics.paidAmount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">En attente</span>
                <span className="font-semibold text-orange-600">
                  {salesMetrics.outstandingAmount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="pt-2 border-t">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Taux de recouvrement</span>
                  <span className="font-semibold">
                    {(
                      (salesMetrics.paidAmount / (salesMetrics.paidAmount + salesMetrics.outstandingAmount)) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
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
                  {purchasingMetrics.paidAmount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">En attente</span>
                <span className="font-semibold text-red-600">
                  {purchasingMetrics.outstandingAmount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="pt-2 border-t">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Taux de règlement</span>
                  <span className="font-semibold">
                    {(
                      (purchasingMetrics.paidAmount /
                        (purchasingMetrics.paidAmount + purchasingMetrics.outstandingAmount)) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Évolution du chiffre d'affaires</CardTitle>
        </CardHeader>
        <CardContent>
          <SalesTrendChart data={salesOverTime} />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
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
                    <p className="text-xs text-muted-foreground">{product.total_quantity} units sold</p>
                  </div>
                  <span className="text-sm font-semibold">
                    {product.total_revenue.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                  </span>
                </div>
              ))}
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
                    <p className="text-xs text-muted-foreground">{customer.total_invoices} invoices</p>
                  </div>
                  <span className="text-sm font-semibold">
                    {customer.total_amount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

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
    </div>
  )
}
