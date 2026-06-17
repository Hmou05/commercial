import { query } from "@/lib/db"
import type { Quote, Customer, Product } from "@/lib/types"
import { QuotesClient } from "./quotes-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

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
    SELECT p.*
    FROM products p
    ORDER BY p.name
  `)
}

async function getTaxes() {
  return await query<any>(`SELECT * FROM tax ORDER BY rate`)
}

export default async function QuotesPage() {
  const session = await requirePermission("manage_quotes")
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
