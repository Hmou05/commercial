import { query } from "@/lib/db"

export interface LatestInvoice {
  id: number
  invoice_number: string
  total_ttc: number
  status: string
  created_at: Date
  customer_name: string | null
}

export interface LatestDeliveryNote {
  id: number
  delivery_note_number: string
  total_ttc: number
  status: string
  invoiced: boolean | null
  created_at: Date
  customer_name: string | null
}

export interface LatestQuote {
  id: number
  quote_number: string
  total_ttc: number
  status: string
  created_at: Date
  customer_name: string | null
}

export interface LowStockProduct {
  id: number
  name: string
  stock_alert: number
  total_stock: number
}

export async function getLatestInvoices(limit = 5) {
  return await query<LatestInvoice>(
    `SELECT i.id, i.invoice_number, i.total_ttc, i.status, i.created_at,
            c.name as customer_name
     FROM sales_invoices i
     LEFT JOIN customers c ON i.customer_id = c.id
     ORDER BY i.created_at DESC
     LIMIT $1`,
    [limit],
  )
}

export async function getLatestDeliveryNotes(limit = 5) {
  return await query<LatestDeliveryNote>(
    `SELECT dn.id, dn.delivery_note_number, dn.total_ttc, dn.status, dn.invoiced, dn.created_at,
            c.name as customer_name
     FROM sales_delivery_notes dn
     LEFT JOIN customers c ON dn.customer_id = c.id
     ORDER BY dn.created_at DESC
     LIMIT $1`,
    [limit],
  )
}

export async function getLatestQuotes(limit = 5) {
  return await query<LatestQuote>(
    `SELECT q.id, q.quote_number, q.total_ttc, q.status, q.created_at,
            c.name as customer_name
     FROM quotes q
     LEFT JOIN customers c ON q.customer_id = c.id
     ORDER BY q.created_at DESC
     LIMIT $1`,
    [limit],
  )
}

export async function getLowStockProducts(limit = 10) {
  return await query<LowStockProduct>(
    `SELECT p.id, p.name, p.stock_alert, p.total_stock
     FROM v_products p
     WHERE p.product_type != 'service'
       AND p.stock_alert > 0
       AND p.total_stock <= p.stock_alert
     ORDER BY (p.stock_alert - p.total_stock) DESC
     LIMIT $1`,
    [limit],
  )
}

interface TodayStatsRow {
  today_revenue: number
  overdue_count: number
  pending_count: number
  month_revenue: number
}

interface SalesTrendRow {
  month: Date
  revenue: number
  invoice_count: number
}

interface PurchaseTrendRow {
  month: Date
  expenses: number
  order_count: number
}

interface DashboardMetricsRow {
  total_revenue: number
  pending_invoices: number
  total_customers: number
  total_products: number
  outstanding_balance: number
}

export async function getTodayStats() {
  const result = await query<TodayStatsRow>(`
    SELECT
      (SELECT COALESCE(SUM(total_ttc), 0) FROM sales_invoices WHERE date = CURRENT_DATE) as today_revenue,
      (SELECT COUNT(*) FROM sales_invoices WHERE status IN ('unpaid', 'overdue') AND due_date < CURRENT_DATE) as overdue_count,
      (SELECT COUNT(*) FROM sales_invoices WHERE status = 'unpaid') as pending_count,
      (SELECT COALESCE(SUM(total_ttc), 0) FROM sales_invoices WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)) as month_revenue
  `)
  return {
    todayRevenue: Number(result[0]?.today_revenue || 0),
    overdueCount: Number(result[0]?.overdue_count || 0),
    pendingCount: Number(result[0]?.pending_count || 0),
    monthRevenue: Number(result[0]?.month_revenue || 0),
  }
}

export async function getSalesTrend(months = 12) {
  const results = await query<SalesTrendRow>(
    `SELECT
       DATE_TRUNC('month', created_at)::date as month,
       COALESCE(SUM(total_ttc), 0) as revenue,
       COUNT(*) as invoice_count
     FROM sales_invoices
     WHERE created_at >= NOW() - INTERVAL '${months} months'
     GROUP BY DATE_TRUNC('month', created_at)
     ORDER BY month ASC`,
  )
  return results.map((r) => ({
    month: new Date(r.month).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }),
    revenue: Number(r.revenue),
    invoiceCount: Number(r.invoice_count),
  }))
}

export async function getPurchaseTrend(months = 12) {
  const results = await query<PurchaseTrendRow>(
    `SELECT
       DATE_TRUNC('month', created_at)::date as month,
       COALESCE(SUM(total_ttc), 0) as expenses,
       COUNT(*) as order_count
     FROM purchase_invoices
     WHERE created_at >= NOW() - INTERVAL '${months} months'
     GROUP BY DATE_TRUNC('month', created_at)
     ORDER BY month ASC`,
  )
  return results.map((r) => ({
    month: new Date(r.month).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }),
    expenses: Number(r.expenses),
    orderCount: Number(r.order_count),
  }))
}

export async function getDashboardMetrics() {
  const metricsResult = await query<DashboardMetricsRow>(`
    SELECT
      (SELECT COALESCE(SUM(total_ttc), 0) FROM sales_invoices) as total_revenue,
      (SELECT COUNT(*) FROM sales_invoices WHERE status = 'unpaid') as pending_invoices,
      (SELECT COUNT(*) FROM customers) as total_customers,
      (SELECT COUNT(*) FROM products) as total_products,
      (SELECT COALESCE(SUM(total_ttc - amount_paid), 0) FROM sales_invoices) as outstanding_balance
  `)

  return {
    totalRevenue: Number(metricsResult[0].total_revenue),
    pendingInvoices: Number(metricsResult[0].pending_invoices),
    totalCustomers: Number(metricsResult[0].total_customers),
    totalProducts: Number(metricsResult[0].total_products),
    outstandingBalance: Number(metricsResult[0].outstanding_balance),
  }
}
