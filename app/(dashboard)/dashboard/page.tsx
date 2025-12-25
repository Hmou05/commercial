import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Users,
  Building2,
  Package,
  AlertTriangle,
  FileText,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Layers,
  Plus,
  Warehouse
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DashboardCharts } from "./components/dashboard-charts";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// getDashboardStats function remains as updated previously...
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
    monthlyExpensesResult,
    topProductsResult,
    categoryDistributionResult,
    customerGrowthResult,
    warehouseStockResult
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
      ORDER BY DATE_TRUNC('month', created_at) ASC
    `),
    query<{ month: string; expenses: string }>(`
      SELECT
        TO_CHAR(date, 'Mon YYYY') as month,
        SUM(total_ttc) as expenses
      FROM purchase_invoices
      WHERE date >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(date, 'Mon YYYY'), DATE_TRUNC('month', date)
      ORDER BY DATE_TRUNC('month', date) ASC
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
    query<{ category_name: string; total_sales: string }>(`
      SELECT c.name as category_name, SUM(sii.total) as total_sales
      FROM sales_invoice_items sii
      JOIN products p ON sii.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      GROUP BY c.name
      ORDER BY total_sales DESC
    `),
    query<{ month: string; count: string }>(`
      SELECT TO_CHAR(created_at, 'Mon YYYY') as month, COUNT(*) as count
      FROM customers
      WHERE created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at) ASC
    `),
    query<{ warehouse_name: string; total_qty: string }>(`
      SELECT w.name as warehouse_name, SUM(s.qty) as total_qty
      FROM stock s
      JOIN warehouses w ON s.warehouse_id = w.id
      GROUP BY w.name
    `)
  ]);

  // Combine monthly revenue and expenses
  const months = Array.from(new Set([
    ...monthlyRevenueResult.map(r => r.month),
    ...monthlyExpensesResult.map(e => e.month)
  ])).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  const financialTrends = months.map(month => {
    const rev = monthlyRevenueResult.find(r => r.month === month);
    const exp = monthlyExpensesResult.find(e => e.month === month);
    return {
      month,
      revenue: Number.parseFloat(rev?.revenue || "0"),
      expenses: Number.parseFloat(exp?.expenses || "0"),
    };
  });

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
    financialTrends,
    topProducts: topProductsResult.map((p) => ({
      product_name: p.product_name,
      total_qty: Number.parseInt(p.total_qty),
    })),
    categoryDistribution: categoryDistributionResult.map(c => ({
      name: c.category_name,
      value: Number.parseFloat(c.total_sales)
    })),
    customerGrowth: customerGrowthResult.map(c => ({
      month: c.month,
      count: Number.parseInt(c.count)
    })),
    warehouseStock: warehouseStockResult.map(w => ({
      name: w.warehouse_name,
      value: Number.parseFloat(w.total_qty)
    }))
  };
}

export default async function DashboardPage() {
  const session = await getSession();
  const stats = await getDashboardStats();

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            Welcome back, {session?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            There is the latest update for the last 30 days. Check now.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white rounded-xl shadow-sm border p-1">
            <Button variant="ghost" size="sm" className="rounded-lg h-9 data-[active=true]:bg-muted">Last Week</Button>
            <Button variant="ghost" size="sm" className="rounded-lg h-9 bg-muted/50" data-active="true">Monthly</Button>
          </div>
          <Button className="rounded-xl h-11 px-6 shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Export Data
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Main Highlight Card - Teal Grad */}
        <Card className="col-span-1 bg-primary text-primary-foreground border-none overflow-hidden relative group transition-all hover:shadow-2xl hover:shadow-primary/30 animate-in-slide-up opacity-0 fill-mode-forwards" style={{ animationDelay: '100ms' }}>
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <Users className="h-32 w-32" />
          </div>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">Overall Customers</CardTitle>
              <button className="opacity-60 hover:opacity-100 italic text-xs transition-opacity">•••</button>
            </div>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="flex items-baseline gap-2">
              <div className="text-4xl font-black tracking-tighter">{stats.totalCustomers}</div>
              <Badge variant="secondary" className="bg-white/20 text-white border-none text-[10px] py-0 h-5 font-bold">+15.2%</Badge>
            </div>
            <p className="text-xs opacity-70 mt-4 leading-relaxed font-medium max-w-[180px]">
              Customer acquisition up by 12% compared to previous month.
            </p>
            <div className="mt-6 flex items-center justify-between">
              <div className="bg-white/10 h-1.5 flex-1 rounded-full overflow-hidden">
                <div className="bg-white h-full w-[65%] transition-all duration-1000 ease-out" />
              </div>
              <span className="text-[10px] font-black ml-4">1,345 today</span>
            </div>
          </CardContent>
        </Card>

        {/* Regular Highlight Cards */}
        <Card className="hover:shadow-xl transition-all duration-300 border-none shadow-sm hover:-translate-y-1 animate-in-slide-up opacity-0 fill-mode-forwards relative overflow-hidden bg-background/50 backdrop-blur-sm" style={{ animationDelay: '200ms' }}>
          <div className="absolute inset-x-0 top-0 h-1 bg-secondary" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-secondary/50 text-secondary-foreground">
                <Users className="h-5 w-5" />
              </div>
              <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Suppliers</CardTitle>
            </div>
            <button className="text-muted-foreground/40 hover:text-muted-foreground italic text-xs transition-colors">•••</button>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-black">{stats.totalSuppliers}</div>
              <Badge className="bg-green-100 text-green-700 border-none text-[10px] font-bold">+10.4%</Badge>
            </div>
            <div className="mt-4 flex gap-1.5 items-end h-10">
              {[40, 70, 45, 90, 65, 80, 55].map((h, i) => (
                <div key={i} className="bg-primary/20 w-full rounded-t-lg transition-all hover:bg-primary" style={{ height: `${h}%`, transitionDelay: `${i * 30}ms` }} />
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-xl transition-all duration-300 border-none shadow-sm hover:-translate-y-1 animate-in-slide-up opacity-0 fill-mode-forwards relative overflow-hidden bg-background/50 backdrop-blur-sm" style={{ animationDelay: '300ms' }}>
          <div className="absolute inset-x-0 top-0 h-1 bg-orange-100" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
                <TrendingUp className="h-5 w-5" />
              </div>
              <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Revenue</CardTitle>
            </div>
            <button className="text-muted-foreground/40 hover:text-muted-foreground italic text-xs transition-colors">•••</button>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-black">
                {stats.financialTrends[stats.financialTrends.length - 1]?.revenue?.toLocaleString('en-US', { notation: 'compact' }) || 0}
              </div>
              <Badge className="bg-primary/10 text-primary border-none text-[10px] font-bold">+16%</Badge>
            </div>
            <p className="text-[10px] text-muted-foreground mt-4 font-medium leading-relaxed">
              Revenue growth from sales activity increased by 15.7% globally.
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-xl transition-all duration-300 border-none shadow-sm hover:-translate-y-1 animate-in-slide-up opacity-0 fill-mode-forwards relative overflow-hidden bg-background/50 backdrop-blur-sm" style={{ animationDelay: '400ms' }}>
          <div className="absolute inset-x-0 top-0 h-1 bg-accent/20" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-accent/20 text-accent-foreground">
                <Warehouse className="h-5 w-5" />
              </div>
              <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Inventory</CardTitle>
            </div>
            <button className="text-muted-foreground/40 hover:text-muted-foreground italic text-xs transition-colors">•••</button>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-black">88.5%</div>
              <Badge className="bg-accent/20 text-accent-foreground border-none text-[10px] font-bold">STABLE</Badge>
            </div>
            <div className="space-y-3 mt-5">
              <div className="flex justify-between items-center group/item cursor-default">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[10px] font-bold text-muted-foreground group-hover/item:text-foreground transition-colors">In Stock</span>
                </div>
                <span className="text-[10px] font-black">754</span>
              </div>
              <div className="flex justify-between items-center group/item cursor-default">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-accent" />
                  <span className="text-[10px] font-bold text-muted-foreground group-hover/item:text-foreground transition-colors">Pending</span>
                </div>
                <span className="text-[10px] font-black">211</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 animate-in-slide-up opacity-0 fill-mode-forwards" style={{ animationDelay: '500ms' }}>
          <DashboardCharts
            financialTrends={stats.financialTrends}
            categoryDistribution={stats.categoryDistribution}
            customerGrowth={stats.customerGrowth}
            warehouseStock={stats.warehouseStock}
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card className="border-none shadow-sm h-fit animate-in-slide-up opacity-0 fill-mode-forwards hover:shadow-lg transition-all" style={{ animationDelay: '600ms' }}>
            <CardHeader>
              <CardTitle className="text-xs font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground/60">
                <Package className="h-4 w-4 text-primary" />
                Inventory Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {stats.topProducts.slice(0, 3).map((product, i) => (
                  <div key={product.product_name} className="flex items-center gap-4 group cursor-default">
                    <div className={`h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-125 ${i === 0 ? 'bg-primary shadow-[0_0_8px_rgba(21,179,146,0.4)]' : i === 1 ? 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.4)]' : 'bg-accent shadow-[0_0_8px_rgba(255,230,109,0.4)]'}`} />
                    <div className="flex-1">
                      <p className="text-xs font-black leading-none group-hover:text-primary transition-colors">{product.product_name}</p>
                      <p className="text-[10px] text-muted-foreground mt-1.5 font-bold uppercase tracking-wider">Status: Operational</p>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="outline" className="w-full mt-8 rounded-xl border-dashed border-2 hover:bg-muted font-bold text-[10px] uppercase tracking-[0.2em] gap-2 h-11 transition-all hover:border-primary/40 hover:text-primary">
                <Plus className="h-4 w-4" />
                Add New Item
              </Button>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm animate-in-slide-up opacity-0 fill-mode-forwards hover:shadow-lg transition-all" style={{ animationDelay: '700ms' }}>
            <CardHeader className="pb-4">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {stats.recentInvoices.slice(0, 4).map((invoice) => (
                  <div key={invoice.invoice_number} className="flex items-center justify-between group cursor-pointer hover:translate-x-1 transition-transform">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-muted group-hover:bg-primary/10 transition-all flex items-center justify-center border border-transparent group-hover:border-primary/20">
                        <DollarSign className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div>
                        <p className="text-xs font-black leading-none group-hover:text-primary transition-colors">{invoice.invoice_number}</p>
                        <p className="text-[10px] text-muted-foreground mt-1.5 font-bold">{invoice.customer_name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-primary">{formatCurrency(invoice.total)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-muted/50 p-1 hidden">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="finance">Finance</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Main content already placed above outside for the new design */}
        </TabsContent>

        <TabsContent value="finance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Receivables</CardTitle>
                <CardDescription>Unpaid customer invoices</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{formatCurrency(stats.unpaidCustomerInvoices.total)}</div>
                <p className="text-sm text-muted-foreground mt-1">{stats.unpaidCustomerInvoices.count} documents pending</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Payables</CardTitle>
                <CardDescription>Unpaid supplier invoices</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600">{formatCurrency(stats.unpaidSupplierInvoices.total)}</div>
                <p className="text-sm text-muted-foreground mt-1">{stats.unpaidSupplierInvoices.count} documents pending</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Operating Margin</CardTitle>
                <CardDescription>Last 6 months average</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {formatCurrency(
                    stats.financialTrends.reduce((acc, curr) => acc + (curr.revenue - curr.expenses), 0) / (stats.financialTrends.length || 1)
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">Average net monthly balance</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalProducts}</div>
                <p className="text-xs text-muted-foreground">In active catalog</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Warehouses</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.warehouseStock.length}</div>
                <p className="text-xs text-muted-foreground">Storage locations</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Stock Alert Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">
                  {((stats.lowStockProducts / (stats.totalProducts || 1)) * 100).toFixed(1)}%
                </div>
                <p className="text-xs text-muted-foreground">Items below threshold</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
