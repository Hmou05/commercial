import { notFound } from "next/navigation"
import { queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { type DocType, type TemplateSpec } from "@/lib/document-templates"
import { getTemplateForType } from "@/lib/document-template-store"
import { PaymentDetailClient } from "./payment-detail-client"

// Party fields come through the first allocation's invoice; allocations
// carry every invoice the payment covers with its recorded share.
async function getPayment(id: string) {
    return await queryOne<any>(
        `
    SELECT
      sp.*,
      sp.method::text as method,
      sp.cheque_status::text as cheque_status,
      u.username as created_by_name,
      (SELECT s.name
        FROM supplier_payment_allocations a
        JOIN purchase_invoices pi ON pi.id = a.invoice_id
        JOIN suppliers s ON s.id = pi.supplier_id
        WHERE a.payment_id = sp.id
        LIMIT 1) as supplier_name,
      (SELECT s.email
        FROM supplier_payment_allocations a
        JOIN purchase_invoices pi ON pi.id = a.invoice_id
        JOIN suppliers s ON s.id = pi.supplier_id
        WHERE a.payment_id = sp.id
        LIMIT 1) as supplier_email,
      COALESCE(
        (SELECT json_agg(
            json_build_object(
              'invoice_id', a.invoice_id,
              'invoice_number', pi.invoice_number,
              'invoice_total', pi.total_ttc,
              'invoice_paid', pi.amount_paid,
              'amount', a.amount)
            ORDER BY pi.date, pi.invoice_number)
         FROM supplier_payment_allocations a
         JOIN purchase_invoices pi ON pi.id = a.invoice_id
         WHERE a.payment_id = sp.id),
        '[]'::json) as allocations
    FROM supplier_payments sp
    LEFT JOIN appuser u ON sp.created_by = u.id
    WHERE sp.id = $1
  `,
        [id],
    )
}

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const numericId = Number(id)

    if (isNaN(numericId)) {
        notFound()
    }

    const payment = await getPayment(numericId.toString())

    if (!payment) {
        notFound()
    }

    const [session, templateSpec] = await Promise.all([
        getSession(),
        getTemplateForType("purchase_payment_receipt" as DocType),
    ])

    return <PaymentDetailClient payment={payment} templateSpec={templateSpec as TemplateSpec | null} preparedBy={session?.name ?? null} />
}
