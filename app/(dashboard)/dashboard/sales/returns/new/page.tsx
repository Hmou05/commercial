import { query } from "@/lib/db"
import ReturnForm from "../return-form"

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
  const [customers, products] = await Promise.all([getCustomers(), getProducts()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">New Customer Return</h1>
        <p className="text-muted-foreground">Create a new return/credit note for a customer</p>
      </div>

      <ReturnForm customers={customers} products={products} />
    </div>
  )
}
