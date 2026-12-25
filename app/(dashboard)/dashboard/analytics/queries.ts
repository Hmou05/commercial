import { differenceInDays } from "date-fns"
import { query } from "@/lib/db"

export interface SalesMetrics {
  totalRevenue: number
  totalInvoices: number
  averageInvoiceValue: number
  paidAmount: number
  outstandingAmount: number
}

export interface PurchasingMetrics {
  totalExpenses: number
  totalPurchaseOrders: number
  averagePurchaseValue: number
  paidAmount: number
  outstandingAmount: number
}

export interface InventoryMetrics {
  totalStockValue: number
  totalProducts: number
  lowStockCount: number
  outOfStockCount: number
}

export interface TopProduct {
  product_id: string
  product_name: string
  total_quantity: number
  total_revenue: number
}

export interface TopCustomer {
  customer_id: string
  customer_name: string
  total_invoices: number
  total_amount: number
}

export interface SalesData {
  month: string
  revenue: number
  invoiceCount: number
}

export interface ExpenseData {
  month: string
  expenses: number
}

export interface AgingBucket {
  label: string
  amount: number
  count: number
}

export interface WarehouseStock {
  warehouse_name: string
  value: number
  productCount: number
}

export async function getSalesMetrics(): Promise<SalesMetrics> {
  try {
    const [invoiceStats] = await query<{
      total_revenue: string
      total_invoices: string
      average_invoice: string
      paid_amount: string
      outstanding_amount: string
    }>(`
      SELECT
        COALESCE(SUM(total_ttc), 0) as total_revenue,
        COUNT(*) as total_invoices,
        COALESCE(AVG(total_ttc), 0) as average_invoice,
        COALESCE(SUM(amount_paid), 0) as paid_amount,
        COALESCE(SUM(total_ttc - amount_paid), 0) as outstanding_amount
      FROM sales_invoices
    `)

    return {
      totalRevenue: Number.parseFloat(invoiceStats?.total_revenue || "0"),
      totalInvoices: Number.parseInt(invoiceStats?.total_invoices || "0"),
      averageInvoiceValue: Number.parseFloat(invoiceStats?.average_invoice || "0"),
      paidAmount: Number.parseFloat(invoiceStats?.paid_amount || "0"),
      outstandingAmount: Number.parseFloat(invoiceStats?.outstanding_amount || "0"),
    }
  } catch (error) {
    console.error("Error fetching sales metrics:", error)
    return {
      totalRevenue: 0,
      totalInvoices: 0,
      averageInvoiceValue: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    }
  }
}

export async function getPurchasingMetrics(): Promise<PurchasingMetrics> {
  try {
    const [invoiceStats] = await query<{
      total_expenses: string
      total_orders: string
      average_order: string
      paid_amount: string
      outstanding_amount: string
    }>(`
      SELECT
        COALESCE(SUM(total_ttc), 0) as total_expenses,
        COUNT(*) as total_orders,
        COALESCE(AVG(total_ttc), 0) as average_order,
        COALESCE(SUM(amount_paid), 0) as paid_amount,
        COALESCE(SUM(total_ttc - amount_paid), 0) as outstanding_amount
      FROM purchase_invoices
    `)

    return {
      totalExpenses: Number.parseFloat(invoiceStats?.total_expenses || "0"),
      totalPurchaseOrders: Number.parseInt(invoiceStats?.total_orders || "0"),
      averagePurchaseValue: Number.parseFloat(invoiceStats?.average_order || "0"),
      paidAmount: Number.parseFloat(invoiceStats?.paid_amount || "0"),
      outstandingAmount: Number.parseFloat(invoiceStats?.outstanding_amount || "0"),
    }
  } catch (error) {
    console.error("Error fetching purchasing metrics:", error)
    return {
      totalExpenses: 0,
      totalPurchaseOrders: 0,
      averagePurchaseValue: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    }
  }
}

export async function getInventoryMetrics(): Promise<InventoryMetrics> {
  try {
    const [stats] = await query<{
      total_value: string
      total_products: string
      low_stock: string
      out_of_stock: string
    }>(`
      SELECT
        COALESCE(SUM(s.qty * p.buy_price_ht), 0) as total_value,
        COUNT(DISTINCT s.product_id) as total_products,
        SUM(CASE WHEN s.qty > 0 AND s.qty <= p.stock_alert THEN 1 ELSE 0 END) as low_stock,
        SUM(CASE WHEN s.qty = 0 THEN 1 ELSE 0 END) as out_of_stock
      FROM stock s
      JOIN products p ON s.product_id = p.id
    `)

    return {
      totalStockValue: Number.parseFloat(stats?.total_value || "0"),
      totalProducts: Number.parseInt(stats?.total_products || "0"),
      lowStockCount: Number.parseInt(stats?.low_stock || "0"),
      outOfStockCount: Number.parseInt(stats?.out_of_stock || "0"),
    }
  } catch (error) {
    console.error("Error fetching inventory metrics:", error)
    return {
      totalStockValue: 0,
      totalProducts: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    }
  }
}

export async function getTopProducts(limit = 5): Promise<TopProduct[]> {
  try {
    const results = await query<{
      product_id: string
      product_name: string
      total_quantity: string
      total_revenue: string
    }>(`
      SELECT
        p.id as product_id,
        p.name as product_name,
        COALESCE(SUM(sii.qty), 0) as total_quantity,
        COALESCE(SUM(sii.total), 0) as total_revenue
      FROM products p
      LEFT JOIN sales_invoice_items sii ON p.id = sii.product_id
      GROUP BY p.id, p.name
      ORDER BY total_revenue DESC
      LIMIT $1
    `, [limit])

    return results.map((row) => ({
      product_id: row.product_id,
      product_name: row.product_name,
      total_quantity: Number.parseInt(row.total_quantity || "0"),
      total_revenue: Number.parseFloat(row.total_revenue || "0"),
    }))
  } catch (error) {
    console.error("Error fetching top products:", error)
    return []
  }
}

export async function getTopCustomers(limit = 5): Promise<TopCustomer[]> {
  try {
    const results = await query<{
      customer_id: string
      customer_name: string
      total_invoices: string
      total_amount: string
    }>(`
      SELECT
        c.id as customer_id,
        c.name as customer_name,
        COUNT(si.id) as total_invoices,
        COALESCE(SUM(si.total_ttc), 0) as total_amount
      FROM customers c
      LEFT JOIN sales_invoices si ON c.id = si.customer_id
      GROUP BY c.id, c.name
      ORDER BY total_amount DESC
      LIMIT $1
    `, [limit])

    return results.map((row) => ({
      customer_id: row.customer_id,
      customer_name: row.customer_name,
      total_invoices: Number.parseInt(row.total_invoices || "0"),
      total_amount: Number.parseFloat(row.total_amount || "0"),
    }))
  } catch (error) {
    console.error("Error fetching top customers:", error)
    return []
  }
}

export async function getSalesOverTime(months = 12): Promise<SalesData[]> {
  try {
    const results = await query<{
      month: string
      revenue: string
      invoice_count: string
    }>(`
      SELECT
        DATE_TRUNC('month', si.created_at)::date as month,
        COALESCE(SUM(si.total_ttc), 0) as revenue,
        COUNT(si.id) as invoice_count
      FROM sales_invoices si
      WHERE si.created_at >= NOW() - INTERVAL '${months} months'
      GROUP BY DATE_TRUNC('month', si.created_at)
      ORDER BY month ASC
    `)

    return results.map((row) => ({
      month: new Date(row.month).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
      revenue: Number.parseFloat(row.revenue || "0"),
      invoiceCount: Number.parseInt(row.invoice_count || "0"),
    }))
  } catch (error) {
    console.error("Error fetching sales over time:", error)
    return []
  }
}

export async function getPurchasesOverTime(months = 12): Promise<ExpenseData[]> {
  try {
    const results = await query<{
      month: string
      expenses: string
    }>(`
      SELECT
        DATE_TRUNC('month', pi.created_at)::date as month,
        COALESCE(SUM(pi.total_ttc), 0) as expenses
      FROM purchase_invoices pi
      WHERE pi.created_at >= NOW() - INTERVAL '${months} months'
      GROUP BY DATE_TRUNC('month', pi.created_at)
      ORDER BY month ASC
    `)

    return results.map((row) => ({
      month: new Date(row.month).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
      expenses: Number.parseFloat(row.expenses || "0"),
    }))
  } catch (error) {
    console.error("Error fetching purchases over time:", error)
    return []
  }
}

export async function getAgingReceivables(): Promise<AgingBucket[]> {
  const buckets: Array<{ label: string; maxDays: number }> = [
    { label: "0â€“30 jours", maxDays: 30 },
    { label: "31â€“60 jours", maxDays: 60 },
    { label: "61â€“90 jours", maxDays: 90 },
    { label: "90+ jours", maxDays: Number.POSITIVE_INFINITY },
  ]

  try {
    const agingInvoices = await query<{
      total_ttc: string
      amount_paid: string
      date: string
    }>(`
      SELECT total_ttc, amount_paid, date
      FROM sales_invoices
      WHERE status IN ('unpaid', 'partial')
    `)

    const totals = buckets.map(() => ({ amount: 0, count: 0 }))
    const today = new Date()

    for (const inv of agingInvoices) {
      const days = differenceInDays(today, new Date(inv.date))
      const balance = Number.parseFloat(inv.total_ttc || "0") - Number.parseFloat(inv.amount_paid || "0")

      const index = buckets.findIndex((b) => days <= b.maxDays)
      if (index >= 0) {
        totals[index].amount += balance
        totals[index].count++
      }
    }

    return buckets.map((bucket, i) => ({
      label: bucket.label,
      amount: totals[i].amount,
      count: totals[i].count,
    }))
  } catch (error) {
    console.error("Error fetching aging receivables:", error)
    return buckets.map((bucket) => ({ label: bucket.label, amount: 0, count: 0 }))
  }
}

export async function getStockByWarehouse(): Promise<WarehouseStock[]> {
  try {
    const results = await query<{
      warehouse_name: string
      value: string
      product_count: string
    }>(`
      SELECT
        w.name as warehouse_name,
        COALESCE(SUM(s.qty * p.buy_price_ht), 0) as value,
        COUNT(DISTINCT s.product_id) as product_count
      FROM stock s
      JOIN products p ON s.product_id = p.id
      JOIN warehouses w ON s.warehouse_id = w.id
      GROUP BY w.id, w.name
      ORDER BY value DESC
    `)

    return results.map((row) => ({
      warehouse_name: row.warehouse_name,
      value: Number.parseFloat(row.value || "0"),
      productCount: Number.parseInt(row.product_count || "0"),
    }))
  } catch (error) {
    console.error("Error fetching stock by warehouse:", error)
    return []
  }
}
