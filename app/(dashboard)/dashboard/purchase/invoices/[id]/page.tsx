import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import type { PurchaseInvoice, PurchaseInvoiceItem } from "@/lib/types"
import { SupplierInvoiceDetail } from "./invoice-detail"
import { requirePermission } from "@/lib/auth"

interface InvoiceWithDetails extends PurchaseInvoice {
  supplier_name: string
  supplier_email?: string
  supplier_phone?: string
  amount_paid: number
  balance: number
  items: PurchaseInvoiceItem[]
  payments: Array<{
    id: number
    amount: number
    payment_method: string
    created_at: string
  }>
  parent_document_data?: { type: string; id: number; number: string }
}

async function getInvoice(id: number) {
  const invoice = (await query<InvoiceWithDetails>(
    `
    SELECT 
      pi.*,
      s.name as supplier_name,
      s.email as supplier_email,
      s.phone as supplier_phone,
      COALESCE((SELECT SUM(amount) FROM supplier_payments WHERE invoice_id = pi.id), 0) as amount_paid,
      json_agg(
        json_build_object(
          'id', pii.id,
          'product_id', pii.product_id,
          'product_name', p.name,
          'qty', pii.qty,
          'price', pii.price,
          'total', pii.total
        )
      ) FILTER (WHERE pii.id IS NOT NULL) as items
    FROM purchase_invoices pi
    JOIN suppliers s ON pi.supplier_id = s.id
    LEFT JOIN purchase_invoice_items pii ON pi.id = pii.invoice_id
    LEFT JOIN products p ON pii.product_id = p.id
    WHERE pi.id = $1
    GROUP BY pi.id, s.id
  `,
    [id],
  )) as any[]

  if (invoice.length === 0) return null

  const inv = invoice[0]
  inv.balance = inv.total_ttc - inv.amount_paid

  // Get payments
  const payments = (await query(
    `
    SELECT id, amount, method as payment_method, created_at
    FROM supplier_payments
    WHERE invoice_id = $1
    ORDER BY created_at DESC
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

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: number }> }) {
  const session = await requirePermission("manage_invoices")
  const { id } = await params
  const numericId = Number(id)

  if (id === "new" || isNaN(numericId)) {
    notFound()
  }

  const invoice = await getInvoice(numericId.toString())

  if (!invoice) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <SupplierInvoiceDetail invoice={invoice} />
    </div>
  )
}
