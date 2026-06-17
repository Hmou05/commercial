import { query } from "@/lib/db"
import { DataTable } from "@/components/ui/data-table"
import { Badge } from "@/components/ui/badge"
import { format, differenceInDays } from "date-fns"
import type { ColumnDef } from "@tanstack/react-table"
import Link from "next/link"
import { Eye, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { requirePermission } from "@/lib/auth"

async function getUnpaidInvoices() {
    return await query<any>(`
    SELECT 
      i.*,
      c.name as customer_name
    FROM sales_invoices i
    JOIN customers c ON i.customer_id = c.id
    WHERE i.status IN ('unpaid', 'partial')
    ORDER BY i.due_date ASC
  `)
}

export default async function DebtTrackingPage() {
    const session = await requirePermission("manage_payments")
    const invoices = await getUnpaidInvoices()
    const today = new Date()

    const columns: ColumnDef<any>[] = [
        {
            accessorKey: "invoice_number",
            header: "Invoice #",
            cell: ({ row }) => <span className="font-mono font-bold">{row.getValue("invoice_number")}</span>
        },
        {
            accessorKey: "customer_name",
            header: "Customer"
        },
        {
            accessorKey: "total_ttc",
            header: "Total",
            cell: ({ row }) => Number(row.getValue("total_ttc")).toLocaleString() + " MAD"
        },
        {
            accessorKey: "amount_paid",
            header: "Paid",
            cell: ({ row }) => Number(row.getValue("amount_paid")).toLocaleString() + " MAD"
        },
        {
            id: "balance",
            header: "Balance",
            cell: ({ row }) => {
                const balance = Number(row.original.total_ttc) - Number(row.original.amount_paid)
                return <span className="font-black text-destructive">{balance.toLocaleString()} MAD</span>
            }
        },
        {
            accessorKey: "due_date",
            header: "Due Date",
            cell: ({ row }) => format(new Date(row.getValue("due_date")), "dd/MM/yyyy")
        },
        {
            id: "aging",
            header: "Age",
            cell: ({ row }) => {
                const days = differenceInDays(today, new Date(row.original.date))
                const isOverdue = new Date(row.original.due_date) < today

                return (
                    <div className="flex items-center gap-2">
                        <Badge variant={isOverdue ? "destructive" : "secondary"}>
                            {days} days
                        </Badge>
                        {isOverdue && <AlertCircle className="h-4 w-4 text-destructive" />}
                    </div>
                )
            }
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <Button variant="ghost" size="icon" asChild>
                    <Link href={`/dashboard/sales/invoices/${row.original.id}`}>
                        <Eye className="h-4 w-4" />
                    </Link>
                </Button>
            )
        }
    ]

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black">Debt Tracking</h1>
                    <p className="text-muted-foreground text-sm">Detailed list of all outstanding receivables.</p>
                </div>
                <Button variant="outline" asChild>
                    <Link href="/dashboard/finance">Back to Hub</Link>
                </Button>
            </div>

            <DataTable
                columns={columns}
                data={invoices}
                searchKey="customer_name"
                searchPlaceholder="Search customers..."
            />
        </div>
    )
}
