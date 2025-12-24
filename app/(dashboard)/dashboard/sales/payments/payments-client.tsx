"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus } from "lucide-react"
import type { CustomerPayment } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"

interface PaymentWithDetails extends CustomerPayment {
  invoice_number: number
  customer_name: string
  payment_method_name: string
}

interface PaymentsClientProps {
  payments: PaymentWithDetails[]
}

export function PaymentsClient({ payments }: PaymentsClientProps) {
  const router = useRouter()

  const columns: ColumnDef<PaymentWithDetails>[] = [
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"))
        return date.toLocaleDateString()
      },
    },
    {
      accessorKey: "invoice_number",
      header: "Invoice",
      cell: ({ row }) => {
        const payment = row.original
        return (
          <Link
            href={`/dashboard/sales/invoices/${payment.invoice_id}`}
            className="font-mono font-medium text-blue-600 hover:underline"
          >
            INV-{row.getValue("invoice_number")}
          </Link>
        )
      },
    },
    {
      accessorKey: "customer_name",
      header: "Customer",
      cell: ({ row }) => <span className="font-medium">{row.getValue("customer_name")}</span>,
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("amount"))
        return <span className="font-mono font-medium text-green-600">{formatCurrency(amount)}</span>
      },
    },
    {
      accessorKey: "payment_method_name",
      header: "Method",
      cell: ({ row }) => <Badge variant="outline">{row.getValue("payment_method_name")}</Badge>,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const payment = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/sales/payments/${payment.id}`}>View Details</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  return (
    <>
      <div className="flex justify-end">
        <Button asChild>
          <Link href="/dashboard/sales/payments/new">
            <Plus className="mr-2 h-4 w-4" />
            Record Payment
          </Link>
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={payments}
        searchKey="customer_name"
        searchPlaceholder="Search by customer..."
      />
    </>
  )
}
