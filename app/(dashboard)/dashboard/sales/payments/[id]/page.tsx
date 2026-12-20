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
      (SELECT c.name
        FROM customer_payment_allocations a
        JOIN sales_invoices si ON si.id = a.invoice_id
        JOIN customers c ON c.id = si.customer_id
        WHERE a.payment_id = sp.id
        LIMIT 1) as customer_name,
      (SELECT c.email
        FROM customer_payment_allocations a
        JOIN sales_invoices si ON si.id = a.invoice_id
        JOIN customers c ON c.id = si.customer_id
        WHERE a.payment_id = sp.id
        LIMIT 1) as customer_email,
      COALESCE(
        (SELECT json_agg(
            json_build_object(
              'invoice_id', a.invoice_id,
              'invoice_number', si.invoice_number,
              'invoice_total', si.total_ttc,
              'invoice_paid', si.amount_paid,
              'amount', a.amount)
            ORDER BY si.date, si.invoice_number)
         FROM customer_payment_allocations a
         JOIN sales_invoices si ON si.id = a.invoice_id
         WHERE a.payment_id = sp.id),
        '[]'::json) as allocations
    FROM customer_payments sp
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
        getTemplateForType("sales_payment_receipt" as DocType),
    ])

    return <PaymentDetailClient payment={payment} templateSpec={templateSpec as TemplateSpec | null} preparedBy={session?.name ?? null} />
}
