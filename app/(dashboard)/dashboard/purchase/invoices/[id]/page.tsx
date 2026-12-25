import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { type DocType, type TemplateSpec } from "@/lib/document-templates"
import { getTemplateForType } from "@/lib/document-template-store"
import type { PurchaseInvoice, PurchaseInvoiceItem } from "@/lib/types"
import { SupplierInvoiceDetail } from "./invoice-detail"

interface InvoiceWithDetails extends PurchaseInvoice {
  supplier_name: string
  supplier_email?: string
  supplier_phone?: string
  amount_paid: number
  balance: number
  items: PurchaseInvoiceItem[]
  payments: Array<{
    id: string
    amount: number
    payment_method: string
    notes: string
    cheque_date: string
    created_at: string
  }>
  parent_document_data?: { type: string; id: string; number: string }
}

async function getInvoice(id: string) {
  const invoice = (await query<InvoiceWithDetails>(
    `
    SELECT 
      pi.*,
      s.name as supplier_name,
      s.email as supplier_email,
      s.phone as supplier_phone,
      pi.amount_paid as amount_paid,
      json_agg(
        json_build_object(
          'id', pii.id,
          'product_id', pii.product_id,
          'product_name', p.name,
          'tax_rate', COALESCE(t.rate, 0),
          'qty', pii.qty,
          'price', pii.price,
          'total', pii.total
        )
      ) FILTER (WHERE pii.id IS NOT NULL) as items
    FROM purchase_invoices pi
    JOIN suppliers s ON pi.supplier_id = s.id
    LEFT JOIN purchase_invoice_items pii ON pi.id = pii.invoice_id
    LEFT JOIN products p ON pii.product_id = p.id
    LEFT JOIN tax t ON p.tax_id = t.id
    WHERE pi.id = $1
    GROUP BY pi.id, s.id
  `,
    [id],
  )) as any[]

  if (invoice.length === 0) return null

  const inv = invoice[0]
  inv.balance = inv.total_ttc - inv.amount_paid

  // Get payments touching this invoice with their per-invoice share;
  // notes and cheque date feed the print règlement box.
  const payments = (await query(
    `
    SELECT sp.id, a.amount, sp.method as payment_method, sp.notes, sp.cheque_date::text as cheque_date, sp.created_at
    FROM supplier_payment_allocations a
    JOIN supplier_payments sp ON sp.id = a.payment_id
    WHERE a.invoice_id = $1
    ORDER BY sp.created_at DESC
    `,
    [id],
  )) as any[]
  inv.payments = payments

  // Get parent document if exists
  if (inv.parent_document) {
    const parentNum = (await query(`SELECT delivery_number as number FROM purchase_delivery_notes WHERE id = $1`, [
      inv.parent_document,
    ])) as any[]
    if (parentNum.length > 0) {
      inv.parent_document_data = {
        type: "Delivery Note",
        id: inv.parent_document,
        number: parentNum[0].number,
      }
    }
  }

  return inv
}

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
    if (id !== "new" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound()
  }

  const [invoice, session, templateSpec] = await Promise.all([
    getInvoice(id),
    getSession(),
    getTemplateForType("purchase_invoice" as DocType),
  ])

  if (!invoice) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <SupplierInvoiceDetail
        invoice={invoice}
        templateSpec={templateSpec as TemplateSpec | null}
        preparedBy={session?.name ?? null}
      />
    </div>
  )
}
