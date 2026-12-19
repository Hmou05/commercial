import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Customer, Product } from "@/lib/types"
import { QuoteForm } from "../quote-form"
import PageHeader from "@/components/layout/PageHeader"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate, COALESCE(SUM(s.qty), 0) as stock
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    LEFT JOIN stock s ON p.id = s.product_id
    GROUP BY p.id, t.rate
    ORDER BY p.name
    `)
}

export default async function NewQuotePage() {
  const [customers, products] = await Promise.all([getCustomers(), getProducts()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Quote" description="Create a new quotation for a customer" />
      <QuoteForm customers={customers} products={products} />
    </div>
  )
}
