import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Quote, Customer, Product } from "@/lib/types"
import { QuotesClient } from "./quotes-client"
import PageHeader from "@/components/layout/PageHeader"

interface QuoteWithCustomer extends Quote {
  customer_name: string
}

async function getQuotes() {
  const quotes = await query<QuoteWithCustomer>(`
    SELECT q.*, c.name as customer_name
    FROM quotes q
    JOIN customers c ON q.customer_id = c.id
    ORDER BY q.created_at DESC
  `)
  return quotes
}

async function getCustomers() {
  return await query<any>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate
    FROM products p
    LEFT JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}

async function getTaxes() {
  return await query<any>(`SELECT * FROM tax ORDER BY rate`)
}

export default async function QuotesPage() {
  const [quotes, customers, products, taxes] = await Promise.all([
    getQuotes(),
    getCustomers(),
    getProducts(),
    getTaxes()
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="Quotes" description="Create and manage customer quotations" />
      <QuotesClient quotes={quotes} customers={customers} products={products} taxes={taxes} />
    </div>
  )
}
