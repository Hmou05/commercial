import { query } from "@/lib/db"
import type { ImportableDeliveryNote } from "../return-form"
import ReturnForm from "../return-form"
import PageHeader from "@/components/layout/PageHeader";

async function getCustomers() {
  const customers = await query<{ id: string; name: string }>(
    `SELECT id, name FROM customers ORDER BY name`,
  )
  return customers
}

async function getProducts() {
  const products = (await query<{ id: string; name: string; price_ttc: number }>(
    `SELECT id, name, sell_price as price_ttc FROM products ORDER BY name`,
  )) as any[]
  return products
}

async function getDeliveryNotes(): Promise<ImportableDeliveryNote[]> {
  return (await query<ImportableDeliveryNote>(`
    SELECT dn.id, dn.delivery_note_number, dn.customer_id as entity_id,
           c.name as entity_name, dn.date, dn.total_ttc, dn.status, dn.warehouse_id
    FROM sales_delivery_notes dn
    JOIN customers c ON dn.customer_id = c.id
    ORDER BY dn.created_at DESC
  `)) as any[]
}

async function getInvoices(customerId?: string) {
  if (!customerId) return []

  const invoices = await query<{ id: string; invoice_number: number }>(
    `SELECT id, invoice_number 
     FROM sales_invoices 
     WHERE customer_id = $1 
     ORDER BY invoice_number DESC`,
    [customerId],
  )
  return invoices
}

export default async function NewReturnPage({ searchParams }: { searchParams: Promise<{ invoice?: string }> }) {
  const { invoice } = await searchParams

  const [customers, products, notes] = await Promise.all([getCustomers(), getProducts(), getDeliveryNotes()])

  // A return started from a sales invoice ("Create Return" on the invoice
  // detail) comes prefilled with that invoice's lines and will be linked to
  // it on save.
  let prefill: { customer_id: string; warehouse_id: string | null; items: { product_id: string; qty: number; price: number }[] } | undefined
  let sourceInvoiceIds: string[] | undefined
  const invoiceId = invoice && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invoice) ? invoice : null
  if (invoiceId) {
    const [row] = await query<{ customer_id: string; warehouse_id: string | null }>(
      `SELECT customer_id, warehouse_id FROM sales_invoices WHERE id = $1`,
      [invoiceId],
    )
    if (row) {
      const items = await query<{ product_id: string; qty: number; price: number }>(
        `SELECT product_id, qty, price FROM sales_invoice_items WHERE invoice_id = $1 ORDER BY order_no`,
        [invoiceId],
      )
      prefill = { customer_id: row.customer_id, warehouse_id: row.warehouse_id, items }
      sourceInvoiceIds = [invoiceId]
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="New Return" description="Create a new return for a customer" />

      <ReturnForm
        customers={customers}
        products={products}
        notes={notes}
        prefill={prefill}
        sourceInvoiceIds={sourceInvoiceIds}
      />
    </div>
  )
}
