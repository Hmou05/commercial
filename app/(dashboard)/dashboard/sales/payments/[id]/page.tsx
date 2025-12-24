import { notFound } from "next/navigation"
import Link from "next/link"
import { query } from "@/lib/db"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

async function getPayment(id: string) {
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

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const payment = await getPayment(id)

    if (!payment) {
        notFound()
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/dashboard/sales/payments">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-2xl font-bold">Payment Details</h1>
                    <p className="text-muted-foreground">
                        Received on {new Date(payment.created_at).toLocaleDateString()}
                    </p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Payment Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Amount Received</span>
                            <span className="text-2xl font-bold text-green-600">
                                {formatCurrency(payment.amount)}
                            </span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Payment Method</span>
                            <span className="font-medium capitalize">{payment.method}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Reference/Notes</span>
                            <span className="font-medium">{payment.notes || "-"}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Recorded By</span>
                            <span className="font-medium">{payment.created_by_name || "Unknown"}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Invoice & Customer</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Invoice Reference</span>
                            <Link
                                href={`/dashboard/sales/invoices/${payment.invoice_id}`}
                                className="font-medium text-primary hover:underline"
                            >
                                INV-{payment.invoice_number}
                            </Link>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Invoice Total</span>
                            <span className="font-medium">{formatCurrency(payment.invoice_total)}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Customer</span>
                            <span className="font-medium">{payment.customer_name}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-muted-foreground">Customer Email</span>
                            <span className="font-medium">{payment.customer_email || "-"}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
