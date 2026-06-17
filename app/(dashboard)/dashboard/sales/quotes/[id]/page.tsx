import { notFound } from "next/navigation"
import { query, queryOne } from "@/lib/db"
import type { Quote, QuoteItem } from "@/lib/types"
import { QuoteDetail } from "./quote-detail"
import { requirePermission } from "@/lib/auth"

interface QuoteWithDetails extends Quote {
  customer_name: string
  customer_phone: string | null
  customer_email: string | null
  customer_address: string | null
  customer_ice: string | null
  tax_name?: string
  tax_rate?: number
}

interface QuoteProductWithDetails extends QuoteItem {
  product_name: string
}

async function getQuote(id: number) {
  const quote = await queryOne<QuoteWithDetails>(
    `
    SELECT q.*, 
      c.name as customer_name, c.phone as customer_phone, 
      c.email as customer_email, c.address as customer_address, c.ice as customer_ice,
      t.name as tax_name, t.rate as tax_rate
    FROM quotes q
    JOIN customers c ON q.customer_id = c.id
    LEFT JOIN tax t ON q.tva = t.id
    WHERE q.id = $1
  `,
    [id],
  )
  return quote
}

async function getQuoteProducts(quoteId: number) {
  return await query<QuoteProductWithDetails>(
    `
    SELECT qi.*, p.name as product_name
    FROM quote_items qi
    JOIN products p ON qi.product_id = p.id
    WHERE qi.quote_id = $1
    ORDER BY qi.order_no
  `,
    [quoteId],
  )
}

export default async function QuoteDetailPage({ params }: { params: Promise<{ id: number }> }) {
  const session = await requirePermission("manage_quotes")
  const { id } = await params
  const numericId = Number(id)

  if (id === "new" || isNaN(numericId)) {
    notFound()
  }

  try {
    const [quote, products] = await Promise.all([getQuote(numericId.toString()), getQuoteProducts(numericId.toString())])

    if (!quote) {
      notFound()
    }

    return <QuoteDetail quote={quote} products={products} />
  } catch (error) {
    console.error("Error loading quote:", error)
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Quote</h1>
        </div>
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">Failed to Load Quote</p>
          <p>An error occurred while loading the quote. Please try again.</p>
        </div>
      </div>
    )
  }
}
