import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { type DocType, type TemplateSpec } from "@/lib/document-templates"
import { getTemplateForType } from "@/lib/document-template-store"
import type { SalesInvoice, SalesInvoiceItem } from "@/lib/types"
import { InvoiceDetail } from "./invoice-detail"

interface InvoiceWithDetails extends SalesInvoice {
  customer_email: string
  customer_phone: string
  customer_address: string
  customer_ice: string
  items: Array<{
    id: string
    product_id: string
    product_name: string
    qty: number
    price: number
    total: number
    tax_rate: number
    source_doc?: string
  }>
  /** Payments allocated to the invoice; feeds the print règlement box. */
  payments?: Array<{ amount: number; method: string; notes: string; cheque_date: string; created_at: string }>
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
      c.ice as customer_ice,
      si.amount_paid as amount_paid,
      (SELECT COUNT(*) FROM customer_payment_allocations WHERE invoice_id = si.id) as payment_count,
      EXISTS (
        SELECT 1 FROM document_relationships 
        WHERE child_document_id = si.id 
        AND child_document_type = 'sales_invoices'
        AND parent_document_type = 'sales_delivery_notes'
      ) as has_dn,
      json_agg(
        json_build_object(
          'id', sii.id,
          'product_id', sii.product_id,
          'product_name', p.name,
          'qty', sii.qty,
          'price', sii.price,
          'total', sii.total,
          'tax_rate', COALESCE(t.rate, 20),
          'source_doc', (
             SELECT 'BL N° ' || sdn.delivery_note_number || ' du ' || TO_CHAR(sdn.date, 'DD/MM/YYYY')
             FROM sales_delivery_notes sdn
             JOIN document_relationships dr ON sdn.id = dr.parent_document_id
             WHERE dr.child_document_id = si.id AND dr.parent_document_type = 'sales_delivery_notes'
             LIMIT 1
          )
        ) ORDER BY sii.order_no
      ) FILTER (WHERE sii.id IS NOT NULL) as items
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.id
    LEFT JOIN sales_invoice_items sii ON si.id = sii.invoice_id
    LEFT JOIN products p ON sii.product_id = p.id
    LEFT JOIN tax t ON p.tax_id = t.id
    WHERE si.id = $1
    GROUP BY si.id, c.id
  `,
    [id],
  )

  return invoice.length > 0 ? invoice[0] : null
}

/** Payments touching the invoice through allocations (print règlement box). */
async function getInvoicePayments(id: string) {
  return query<NonNullable<InvoiceWithDetails["payments"]>[number]>(
    `
    SELECT a.amount, cp.method::text as method, cp.notes, cp.cheque_date::text as cheque_date, cp.created_at
    FROM customer_payment_allocations a
    JOIN customer_payments cp ON cp.id = a.payment_id
    WHERE a.invoice_id = $1
    ORDER BY cp.created_at DESC
  `,
    [id],
  )
}

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (id !== "new" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound()
  }

  const [invoice, session, templateSpec] = await Promise.all([
    getInvoice(id),
    getSession(),
    getTemplateForType("sales_invoice" as DocType),
  ])

  if (!invoice) {
    notFound()
  }

  // The print sheet shows each payment allocated to the invoice in the
  // règlement box; load them alongside the rest.
  invoice.payments = await getInvoicePayments(id)

  return (
    <div className="space-y-6">
      <InvoiceDetail invoice={invoice} templateSpec={templateSpec as TemplateSpec | null} preparedBy={session?.name ?? null} />
    </div>
  )
}
