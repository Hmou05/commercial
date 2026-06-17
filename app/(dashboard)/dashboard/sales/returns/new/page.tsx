import { query } from "@/lib/db"
import ReturnForm from "../return-form"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getCustomers() {
  const customers = await query<{ id: number; name: string }>(
    `SELECT id, name FROM customers ORDER BY name`,
  )
  return customers
}

async function getProducts() {
  const products = (await query<{ id: number; name: string; price_ttc: number }>(
    `SELECT id, name, sell_price as price_ttc FROM products ORDER BY name`,
  )) as any[]
  return products
}

async function getInvoices(customerId?: string) {
  if (!customerId) return []

  const invoices = await query<{ id: number; invoice_number: number }>(
    `SELECT id, invoice_number 
     FROM sales_invoices 
     WHERE customer_id = $1 
     ORDER BY invoice_number DESC`,
    [customerId],
  )
  return invoices
}

export default async function NewReturnPage() {
  const session = await requirePermission("manage_invoices")
  const [customers, products] = await Promise.all([getCustomers(), getProducts()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Return" description="Create a new return for a customer" />

      <ReturnForm customers={customers} products={products} />
    </div>
  )
}
