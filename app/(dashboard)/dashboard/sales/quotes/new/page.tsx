import { query } from "@/lib/db"
import type { Customer, Product } from "@/lib/types"
import { QuoteForm } from "../quote-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT p.*, COALESCE(SUM(s.qty), 0) as stock
    FROM products p
    LEFT JOIN stock s ON p.id = s.product_id
    GROUP BY p.id
    ORDER BY p.name
    `)
}

export default async function NewQuotePage() {
  const session = await requirePermission("manage_quotes")
  const [customers, products] = await Promise.all([getCustomers(), getProducts()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Quote" description="Create a new quotation for a customer" />
      <QuoteForm customers={customers} products={products} />
    </div>
  )
}
