import { query } from "@/lib/db"

export async function getSalesReport(startDate: Date, endDate: Date) {
  try {
    const result = await query(
      `
      SELECT 
        DATE(si.created_at) as date,
        COUNT(DISTINCT si.id) as order_count,
        SUM(si.total_ttc) as total_revenue,
        COUNT(DISTINCT si.customer_id) as unique_customers
      FROM sales_invoices si
      WHERE si.created_at BETWEEN $1 AND $2
      GROUP BY DATE(si.created_at)
      ORDER BY date DESC
    `,
      [startDate, endDate],
    )
    return result
  } catch (error) {
    console.error("Error fetching sales report:", error)
    return []
  }
}

export async function getPurchaseReport(startDate: Date, endDate: Date) {
  try {
    const result = await query(
      `
      SELECT 
        DATE(pi.created_at) as date,
        COUNT(DISTINCT pi.id) as order_count,
        SUM(pi.total_ttc) as total_spending,
        COUNT(DISTINCT pi.supplier_id) as unique_suppliers
      FROM purchase_invoices pi
      WHERE pi.created_at BETWEEN $1 AND $2
      GROUP BY DATE(pi.created_at)
      ORDER BY date DESC
    `,
      [startDate, endDate],
    )
    return result
  } catch (error) {
    console.error("Error fetching purchase report:", error)
    return []
  }
}

export async function getInventoryReport() {
  try {
    const result = await query(
      `
      SELECT 
        p.id,
        p.name,
        c.name as category,
        SUM(s.qty) as total_stock,
        COUNT(DISTINCT s.warehouse_id) as warehouses,
        p.buy_price_ht,
        SUM(s.qty * p.buy_price_ht) as stock_value
      FROM products p
      LEFT JOIN stock s ON p.id = s.product_id
      LEFT JOIN categories c ON p.category_id = c.id
      GROUP BY p.id, p.name, c.name, p.buy_price_ht
      ORDER BY stock_value DESC NULLS LAST
    `,
    )
    return result
  } catch (error) {
    console.error("Error fetching inventory report:", error)
    return []
  }
}

export async function getCustomerAnalytics() {
  try {
    const result = await query(
      `
      SELECT 
        c.id,
        c.name,
        COUNT(DISTINCT si.id) as total_orders,
        SUM(si.total_ttc) as total_spending,
        MAX(si.created_at) as last_order_date,
        AVG(si.total_ttc) as avg_order_value
      FROM customers c
      LEFT JOIN sales_invoices si ON c.id = si.customer_id
      GROUP BY c.id, c.name
      ORDER BY total_spending DESC NULLS LAST
    `,
    )
    return result
  } catch (error) {
    console.error("Error fetching customer analytics:", error)
    return []
  }
}

export async function getSupplierAnalytics() {
  try {
    const result = await query(
      `
      SELECT 
        s.id,
        s.name,
        COUNT(DISTINCT pi.id) as total_orders,
        SUM(pi.total_ttc) as total_spending,
        MAX(pi.created_at) as last_order_date,
        AVG(pi.total_ttc) as avg_order_value
      FROM suppliers s
      LEFT JOIN purchase_invoices pi ON s.id = pi.supplier_id
      GROUP BY s.id, s.name
      ORDER BY total_spending DESC NULLS LAST
    `,
    )
    return result
  } catch (error) {
    console.error("Error fetching supplier analytics:", error)
    return []
  }
}

export async function getPaymentMetrics() {
  try {
    const result = await query(
      `
      SELECT 
        'Customer' as type,
        COUNT(CASE WHEN si.status = 'paid' THEN 1 END) as paid_count,
        COUNT(CASE WHEN si.status != 'paid' THEN 1 END) as pending_count,
        SUM(CASE WHEN si.status = 'paid' THEN si.total_ttc ELSE 0 END) as paid_amount,
        SUM(CASE WHEN si.status != 'paid' THEN si.total_ttc ELSE 0 END) as pending_amount
      FROM sales_invoices si
      UNION ALL
      SELECT 
        'Supplier' as type,
        COUNT(CASE WHEN pi.status = 'paid' THEN 1 END) as paid_count,
        COUNT(CASE WHEN pi.status != 'paid' THEN 1 END) as pending_count,
        SUM(CASE WHEN pi.status = 'paid' THEN pi.total_ttc ELSE 0 END) as paid_amount,
        SUM(CASE WHEN pi.status != 'paid' THEN pi.total_ttc ELSE 0 END) as pending_amount
      FROM purchase_invoices pi
    `,
    )
    return result
  } catch (error) {
    console.error("Error fetching payment metrics:", error)
    return []
  }
}
