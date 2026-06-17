import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { PaymentDetailClient } from "./payment-detail-client"
import { requirePermission } from "@/lib/auth"

async function getPayment(id: number) {
    const result = await query<any>(
        `
    SELECT 
      sp.*,
      si.invoice_number,
      si.total_ttc as invoice_total,
      si.amount_paid as invoice_paid,
      c.id as customer_id,
      c.name as customer_name,
      c.email as customer_email,
      u.username as created_by_name
    FROM customer_payments sp
    JOIN sales_invoices si ON sp.invoice_id = si.id
    JOIN customers c ON si.customer_id = c.id
    LEFT JOIN appuser u ON sp.created_by = u.id
    WHERE sp.id = $1
  `,
        [id],
    )

    return result.length > 0 ? result[0] : null
}

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: number }> }) {
    const session = await requirePermission("manage_payments")
    const { id } = await params
    const numericId = Number(id)

    if (isNaN(numericId)) {
        notFound()
    }

    const payment = await getPayment(numericId.toString())

    if (!payment) {
        notFound()
    }

    return <PaymentDetailClient payment={payment} />
}
