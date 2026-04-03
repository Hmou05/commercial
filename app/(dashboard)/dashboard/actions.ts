"use server"

import { query } from "@/lib/db"

export async function getDashboardData() {
    try {
        // 1. Core Metrics
        const metricsResult = await query<any>(`
      SELECT 
        (SELECT COALESCE(SUM(total_ttc), 0) FROM sales_invoices) as total_revenue,
        (SELECT COUNT(*) FROM sales_invoices WHERE status = 'unpaid') as pending_invoices,
        (SELECT COUNT(*) FROM customers) as total_customers,
        (SELECT COUNT(*) FROM products) as total_products,
        (SELECT COALESCE(SUM(total_ttc - amount_paid), 0) FROM sales_invoices) as outstanding_balance
    `)

        // 2. Profitability by Category (Heatmap data)
        // Formula: Sum( (item.price - item.buy_price_avg) * item.qty )
        // Note: buy_price_avg would be the WAC. Assuming products table has buy_price_ht/ttc.
        // Simplifying: Sales TTC - Cost (Buy Price TTC)
        const profitabilityResult = await query<any>(`
      SELECT 
        c.name as category,
        SUM(si_items.total - (p.buy_price_ht * si_items.qty)) as net_margin,
        SUM(si_items.total) as revenue
      FROM sales_invoice_items si_items
      JOIN products p ON si_items.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      GROUP BY c.id, c.name
      ORDER BY net_margin DESC
      LIMIT 10
    `)

        // 3. Activity Feed (Last 10 audits)
        const activitiesResult = await query<any>(`
      SELECT 
        al.*,
        u.first_name,
        u.last_name
      FROM audit_logs al
      JOIN appuser u ON al.changed_by = u.id
      ORDER BY al.created_at DESC
      LIMIT 10
    `)

        return {
            metrics: {
                totalRevenue: Number(metricsResult[0].total_revenue),
                pendingInvoices: Number(metricsResult[0].pending_invoices),
                totalCustomers: Number(metricsResult[0].total_customers),
                totalProducts: Number(metricsResult[0].total_products),
                outstandingBalance: Number(metricsResult[0].outstanding_balance)
            },
            profitability: profitabilityResult.map((r: any) => ({
                name: r.category,
                margin: Number(r.net_margin),
                revenue: Number(r.revenue),
                profitability: r.revenue > 0 ? (Number(r.net_margin) / Number(r.revenue)) * 100 : 0
            })),
            activities: activitiesResult.map((a: any) => ({
                id: a.id,
                user: `${a.first_name} ${a.last_name}`,
                action: a.operation,
                target: a.table_name,
                timestamp: a.created_at
            }))
        }
    } catch (error) {
        console.error("Dashboard data error:", error)
        return null
    }
}
