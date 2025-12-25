import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  Building2,
  Package,
  AlertTriangle,
  FileText,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

async function getDashboardStats() {
  const [
    customersResult,
    suppliersResult,
    productsResult,
    lowStockResult,
    pendingQuotesResult,
    unpaidCustomerInvoicesResult,
    unpaidSupplierInvoicesResult,
    recentInvoicesResult,
    monthlyRevenueResult,
    topProductsResult,
  ] = await Promise.all([
    query<{ count: string }>("SELECT COUNT(*) as count FROM customers"),
    query<{ count: string }>("SELECT COUNT(*) as count FROM suppliers"),
    query<{ count: string }>("SELECT COUNT(*) as count FROM products"),
    query<{ count: string }>(`
      SELECT COUNT(*) as count FROM stock s
      JOIN products p ON s.product_id = p.id
      WHERE s.qty <= p.stock_alert
    `),
    query<{ count: string }>(
      `SELECT COUNT(*) as count FROM quotes WHERE status = 'draft'`,
    ),
    query<{ count: string; total: string }>(`
      SELECT COUNT(*) as count, COALESCE(SUM(total_ttc), 0) as total
      FROM sales_invoices WHERE status != 'paid'
    `),
    query<{ count: string; total: string }>(`
      SELECT COUNT(*) as count, COALESCE(SUM(total_ttc), 0) as total
      FROM purchase_invoices WHERE status != 'paid'
    `),
    query<{
      invoice_number: string;
      customer_name: string;
      total: number;
      created_at: string;
    }>(`
      SELECT si.invoice_number, c.name as customer_name, si.total_ttc as total, si.created_at
      FROM sales_invoices si
      JOIN customers c ON si.customer_id = c.id
      ORDER BY si.created_at DESC
      LIMIT 5
    `),
    query<{ month: string; revenue: string }>(`
      SELECT
        TO_CHAR(created_at, 'Mon YYYY') as month,
        SUM(total_ttc) as revenue
      FROM sales_invoices
      WHERE created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at) DESC
      LIMIT 6
    `),
    query<{ product_name: string; total_qty: string }>(`
      SELECT p.name as product_name, SUM(sii.qty) as total_qty
      FROM sales_invoice_items sii
      JOIN products p ON sii.product_id = p.id
      JOIN sales_invoices si ON sii.invoice_id = si.id
      WHERE si.created_at >= NOW() - INTERVAL '30 days'
      GROUP BY p.name
      ORDER BY SUM(sii.qty) DESC
      LIMIT 5
    `),
  ]);

  return {
    totalCustomers: Number.parseInt(customersResult[0]?.count || "0"),
    totalSuppliers: Number.parseInt(suppliersResult[0]?.count || "0"),
    totalProducts: Number.parseInt(productsResult[0]?.count || "0"),
    lowStockProducts: Number.parseInt(lowStockResult[0]?.count || "0"),
    pendingQuotes: Number.parseInt(pendingQuotesResult[0]?.count || "0"),
    unpaidCustomerInvoices: {
      count: Number.parseInt(unpaidCustomerInvoicesResult[0]?.count || "0"),
      total: Number.parseFloat(unpaidCustomerInvoicesResult[0]?.total || "0"),
    },
    unpaidSupplierInvoices: {
      count: Number.parseInt(unpaidSupplierInvoicesResult[0]?.count || "0"),
      total: Number.parseFloat(unpaidSupplierInvoicesResult[0]?.total || "0"),
    },
    recentInvoices: recentInvoicesResult,
    monthlyRevenue: monthlyRevenueResult.map((r) => ({
      month: r.month,
      revenue: Number.parseFloat(r.revenue),
    })),
    topProducts: topProductsResult.map((p) => ({
      product_name: p.product_name,
      total_qty: Number.parseInt(p.total_qty),
    })),
  };
}

export default async function DashboardPage() {
  const session = await getSession();
  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          Welcome back, {session?.name}
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s an overview of your business
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Customers
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCustomers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Suppliers
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSuppliers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Products
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Low Stock Alerts
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {stats.lowStockProducts}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Quotes
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingQuotes}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting customer response
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Receivables</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.unpaidCustomerInvoices.total.toLocaleString("en-US", {
                style: "currency",
                currency: "MAD",
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.unpaidCustomerInvoices.count} unpaid invoice(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Payables</CardTitle>
            <TrendingDown className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.unpaidSupplierInvoices.total.toLocaleString("en-US", {
                style: "currency",
                currency: "MAD",
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.unpaidSupplierInvoices.count} unpaid invoice(s)
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.recentInvoices.map((invoice) => (
                <div
                  key={invoice.invoice_number}
                  className="flex justify-between items-center border-b pb-2 last:border-0"
                >
                  <div>
                    <p className="font-medium">{invoice.invoice_number}</p>
                    <p className="text-sm text-muted-foreground">
                      {invoice.customer_name}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {typeof invoice.total == "number"
                        ? invoice.total.toFixed(2)
                        : 0}{" "}
                      MAD
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(invoice.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topProducts.map((product, index) => (
                <div
                  key={product.product_name}
                  className="flex justify-between items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                      {index + 1}
                    </div>
                    <p className="font-medium">{product.product_name}</p>
                  </div>
                  <Badge variant="secondary">{product.total_qty} units</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monthly Revenue (Last 6 Months)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {stats.monthlyRevenue.reverse().map((data) => (
              <div
                key={data.month}
                className="flex justify-between items-center"
              >
                <span className="text-sm font-semibold">
                  {data.revenue.toLocaleString()} MAD
                </span>
                <span className="text-sm font-medium">{data.month}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
