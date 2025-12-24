"use client"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Eye, CreditCard } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { SalesInvoice } from "@/lib/types"

interface InvoiceWithDetails extends SalesInvoice {
  customer_name: string
}

interface InvoicesClientProps {
  invoices: InvoiceWithDetails[]
}

export function InvoicesClient({ invoices }: InvoicesClientProps) {
  const router = useRouter()

  const columns: ColumnDef<InvoiceWithDetails>[] = [
    {
      accessorKey: "invoice_number",
      header: "Invoice #",
      cell: ({ row }) => <span className="font-mono font-medium">{row.getValue("invoice_number")}</span>,
    },
    {
      accessorKey: "customer_name",
      header: "Customer",
      cell: ({ row }) => <span className="font-medium">{row.getValue("customer_name")}</span>,
    },
    {
      accessorKey: "total_ttc",
      header: "Amount",
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("total_ttc"))
        return amount.toLocaleString("en-US", { style: "currency", currency: "MAD" })
      },
    },
    {
      id: "balance",
      header: "Balance",
      cell: ({ row }) => {
        const total = row.original.total_ttc
        const paid = row.original.amount_paid
        const balance = total - paid
        return (
          <span className={balance > 0 ? "text-destructive font-medium" : "text-green-600"}>
            {balance.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
          </span>
        )
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        const isPaid = status === "paid"
        return (
          <Badge
            variant={isPaid ? "default" : "secondary"}
            className={
              isPaid
                ? "bg-green-100 text-green-800 hover:bg-green-100"
                : "bg-orange-100 text-orange-800 hover:bg-orange-100"
            }
          >
            {status.toUpperCase()}
          </Badge>
        )
      },
    },
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"))
        return date.toLocaleDateString()
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const invoice = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/sales/invoices/${invoice.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Link>
              </DropdownMenuItem>
              {invoice.status !== 'paid' && (
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/payments/new?invoice=${invoice.id}`}>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Add Payment
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  return (
    <>
      <Tabs defaultValue="all" className="space-y-4">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unpaid">Unpaid</TabsTrigger>
            <TabsTrigger value="partial">Partial</TabsTrigger>
            <TabsTrigger value="paid">Paid</TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
          </TabsList>
          <Button asChild>
            <Link href="/dashboard/sales/invoices/new">
              <Plus className="mr-2 h-4 w-4" />
              New Invoice
            </Link>
          </Button>
        </div>

        <TabsContent value="all" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
          />
        </TabsContent>
        <TabsContent value="unpaid" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "unpaid")}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
          />
        </TabsContent>
        <TabsContent value="partial" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "partial")}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
          />
        </TabsContent>
        <TabsContent value="paid" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "paid")}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
          />
        </TabsContent>
        <TabsContent value="draft" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "draft")}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
          />
        </TabsContent>
      </Tabs>
    </>
  )
}
