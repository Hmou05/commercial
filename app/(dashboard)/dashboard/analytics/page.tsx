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
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { DollarSign, TrendingUp, Package } from "lucide-react"

const COLORS = ["#3b82f6", "#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a"]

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
      <div>
        <h1 className="text-3xl font-bold">Analytics & Reports</h1>
        <p className="text-muted-foreground">Comprehensive business metrics and insights</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {salesMetrics.totalRevenue.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
            </div>
            <p className="text-xs text-muted-foreground">{salesMetrics.totalInvoices} invoices</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {purchasingMetrics.totalExpenses.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
            </div>
            <p className="text-xs text-muted-foreground">{purchasingMetrics.totalPurchaseOrders} orders</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Gross Profit</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {profitMargin.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
            </div>
            <p className={`text-xs ${profitMarginPercent >= 0 ? "text-green-600" : "text-red-600"}`}>
              {profitMarginPercent.toFixed(1)}% margin
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <Package className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventoryMetrics.totalStockValue.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
            </div>
            <p className="text-xs text-muted-foreground">{inventoryMetrics.totalProducts} products</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Receivables Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Collected</span>
                <span className="font-semibold">
                  {salesMetrics.paidAmount.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Outstanding</span>
                <span className="font-semibold text-orange-600">
                  {salesMetrics.outstandingAmount.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="pt-2 border-t">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Collection Rate</span>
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
            <CardTitle className="text-base">Payables Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Paid</span>
                <span className="font-semibold">
                  {purchasingMetrics.paidAmount.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Outstanding</span>
                <span className="font-semibold text-red-600">
                  {purchasingMetrics.outstandingAmount.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="pt-2 border-t">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Payment Rate</span>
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
          <CardTitle>Sales Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesOverTime}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#3b82f6" name="Revenue (MAD)" />
              <Line type="monotone" dataKey="invoiceCount" stroke="#2563eb" name="Invoice Count" yAxisId="right" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topProducts.map((product, index) => (
                <div key={product.product_id} className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{product.product_name}</p>
                    <p className="text-xs text-muted-foreground">{product.total_quantity} units sold</p>
                  </div>
                  <span className="text-sm font-semibold">
                    {product.total_revenue.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 5 Customers</CardTitle>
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
                    {customer.total_amount.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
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
            <CardTitle>Inventory Health</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={[
                    { name: "In Stock", value: inventoryMetrics.totalProducts - inventoryMetrics.lowStockCount },
                    { name: "Low Stock", value: inventoryMetrics.lowStockCount - inventoryMetrics.outOfStockCount },
                    { name: "Out of Stock", value: inventoryMetrics.outOfStockCount },
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inventory Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-sm text-muted-foreground">Total Products</span>
                <span className="font-semibold">{inventoryMetrics.totalProducts}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-sm text-muted-foreground">Low Stock Items</span>
                <span className="font-semibold text-yellow-600">{inventoryMetrics.lowStockCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Out of Stock</span>
                <span className="font-semibold text-red-600">{inventoryMetrics.outOfStockCount}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
