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
      s.id as supplier_id,
      s.name as supplier_name,
      s.email as supplier_email,
      u.username as created_by_name
    FROM supplier_payments sp
    JOIN purchase_invoices si ON sp.invoice_id = si.id
    JOIN suppliers s ON si.supplier_id = s.id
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
