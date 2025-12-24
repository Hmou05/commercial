import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import type { SalesInvoice, SalesInvoiceItem } from "@/lib/types"
import { InvoiceDetail } from "./invoice-detail"

interface InvoiceWithDetails extends SalesInvoice {
  customer_name: string
  customer_email: string
  customer_phone: string
  customer_address: string
  amount_paid: number
  products: SalesInvoiceItem[]
  source_delivery_notes?: Array<{ id: string; delivery_number: number }>
}

async function getInvoice(id: string) {
  const invoice = await query<InvoiceWithDetails>(
    `
    SELECT 
      si.*,
      c.name as customer_name,
      c.email as customer_email,
      c.phone as customer_phone,
      c.address as customer_address,
      COALESCE((SELECT SUM(amount) FROM customer_payments WHERE invoice_id = si.id), 0) as amount_paid,
      json_agg(
        json_build_object(
          'id', sii.id,
          'product_id', sii.product_id,
          'product_name', p.name,
          'qty', sii.qty,
          'price', sii.price,
          'total', sii.total
        ) ORDER BY sii.order_no
      ) FILTER (WHERE sii.id IS NOT NULL) as items
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.id
    LEFT JOIN sales_invoice_items sii ON si.id = sii.invoice_id
    LEFT JOIN products p ON sii.product_id = p.id
    WHERE si.id = $1
    GROUP BY si.id, c.id
  `,
    [id],
  )

  return invoice.length > 0 ? invoice[0] : null
}

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  if (id === "new") {
    notFound()
  }

  const invoice = await getInvoice(id)

  if (!invoice) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <InvoiceDetail invoice={invoice} />
    </div>
  )
}
