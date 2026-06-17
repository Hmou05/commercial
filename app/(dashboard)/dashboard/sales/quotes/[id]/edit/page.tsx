import { notFound } from "next/navigation"
import { query, queryOne } from "@/lib/db"
import type { Customer, Product, Quote } from "@/lib/types"
import { QuoteForm } from "../../quote-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

interface QuoteWithItems extends Quote {
  items: Array<{
    id: number
    product_id: number
    qty: number
    price: number
    total: number
    order_no: number
  }>
  tax_id?: number | null
  tax_rate?: number
}

async function getQuote(id: number): Promise<QuoteWithItems | null> {
  const quote = await queryOne<QuoteWithItems>(
    `
    SELECT
      q.id, q.customer_id, q.partner_name, q.partner_address, q.quote_number,
      q.date, q.validity_days, q.notes, q.total_ht, q.tva, q.total_tva, q.total_ttc,
      q.status, q.created_by, q.updated_by, q.created_at, q.updated_at,
      t.id as tax_id, t.rate as tax_rate,
      COALESCE(
        (
          SELECT json_agg(row_to_json(li) ORDER BY li.order_no)
          FROM (
            SELECT qi.id, qi.product_id, qi.qty, qi.price, qi.total, qi.order_no
            FROM quote_items qi
            WHERE qi.quote_id = q.id
            ORDER BY qi.order_no
          ) li
        ),
        '[]'::json
      ) as items
    FROM quotes q
    LEFT JOIN tax t ON q.tva = t.id
    WHERE q.id = $1
  `,
    [id],
  )

  return quote
}

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; tax_id: number | null }>(`
    SELECT p.*, COALESCE(SUM(s.qty), 0) as stock
    FROM products p
    LEFT JOIN stock s ON p.id = s.product_id
    GROUP BY p.id
    ORDER BY p.name
  `)
}

export default async function EditQuotePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("manage_quotes")

  const { id } = await params
  const numericId = Number(id)
  if (!Number.isFinite(numericId) || numericId <= 0) {
    notFound()
  }

  const [quote, customers, products] = await Promise.all([
    getQuote(numericId),
    getCustomers(),
    getProducts(),
  ])

  if (!quote) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Edit Quote ${quote.quote_number ?? ""}`.trim()}
        description="Update quote details and line items"
      />
      <QuoteForm
        customers={customers}
        products={products}
        initialData={quote}
      />
    </div>
  )
}
