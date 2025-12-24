import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const searchParams = req.nextUrl.searchParams
    const q = searchParams.get("q") || ""

    if (q.length < 2) {
      return NextResponse.json({ results: [] })
    }

    const searchTerm = `%${q}%`
    const results: any[] = []

    // Search customers
    const customers = await query(
      `
      SELECT id, name, email, phone
      FROM customers
      WHERE (name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1)
      LIMIT 10
      `,
      [searchTerm],
    )

    customers.forEach((c: any) => {
      results.push({
        id: c.id,
        type: "customer",
        title: c.name,
        subtitle: c.email || c.phone,
        href: `/dashboard/contacts/customers/${c.id}`,
      })
    })

    // Search suppliers
    const suppliers = await query(
      `
      SELECT id, name, email, phone
      FROM suppliers
      WHERE (name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1)
      LIMIT 10
      `,
      [searchTerm],
    )

    suppliers.forEach((s: any) => {
      results.push({
        id: s.id,
        type: "supplier",
        title: s.name,
        subtitle: s.email || s.phone,
        href: `/dashboard/contacts/suppliers/${s.id}`,
      })
    })

    // Search products
    const products = await query(
      `
      SELECT id, name, sell_price as price_ttc
      FROM products
      WHERE name ILIKE $1
      LIMIT 10
      `,
      [searchTerm],
    )

    products.forEach((p: any) => {
      results.push({
        id: p.id,
        type: "product",
        title: p.name,
        subtitle: `${Number(p.price_ttc || 0).toFixed(2)} MAD`,
        href: `/dashboard/inventory/products/${p.id}`,
      })
    })

    // Search customer invoices
    const customerInvoices = await query(
      `
      SELECT ci.id, ci.invoice_number, c.name as customer_name, ci.total_ttc
      FROM sales_invoices ci
      JOIN customers c ON ci.customer_id = c.id
      WHERE (ci.invoice_number::text ILIKE $1 OR c.name ILIKE $1)
      LIMIT 10
      `,
      [searchTerm],
    )

    customerInvoices.forEach((inv: any) => {
      results.push({
        id: inv.id,
        type: "invoice",
        title: `Invoice #${inv.invoice_number}`,
        subtitle: `${inv.customer_name} - ${Number(inv.total_ttc || 0).toFixed(2)} MAD`,
        href: `/dashboard/sales/invoices/${inv.id}`,
      })
    })

    // Search quotes
    const quotesArr = await query(
      `
      SELECT q.id, q.quote_number, c.name as customer_name, q.total_ttc, q.status
      FROM quotes q
      JOIN customers c ON q.customer_id = c.id
      WHERE (q.quote_number::text ILIKE $1 OR c.name ILIKE $1)
      LIMIT 10
      `,
      [searchTerm],
    )

    quotesArr.forEach((quote: any) => {
      results.push({
        id: quote.id,
        type: "quote",
        title: `Quote #${quote.quote_number}`,
        subtitle: `${quote.customer_name} - ${quote.status}`,
        href: `/dashboard/sales/quotes/${quote.id}`,
      })
    })

    // Search purchase orders
    const orders = await query(
      `
      SELECT o.id, o.order_number, s.name as supplier_name, o.total_ttc
      FROM purchase_orders o
      JOIN suppliers s ON o.supplier_id = s.id
      WHERE (o.order_number::text ILIKE $1 OR s.name ILIKE $1)
      LIMIT 10
      `,
      [searchTerm],
    )

    orders.forEach((order: any) => {
      results.push({
        id: order.id,
        type: "order",
        title: `Order #${order.order_number}`,
        subtitle: `${order.supplier_name} - ${Number(order.total_ttc || 0).toFixed(2)} MAD`,
        href: `/dashboard/purchase/orders/${order.id}`,
      })
    })

    return NextResponse.json({ results: results.slice(0, 20) })
  } catch (error) {
    console.error("Search error:", error)
    return NextResponse.json({ error: "Search failed" }, { status: 500 })
  }
}
