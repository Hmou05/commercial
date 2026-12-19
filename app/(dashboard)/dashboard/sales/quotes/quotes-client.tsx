"use client"

import { formatCurrency } from "@/lib/utils"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { MoreHorizontal, Eye, Trash2, Plus, Pencil } from "lucide-react"
import { toast } from "sonner"
import type { Quote, Customer, Product } from "@/lib/types"
import { deleteQuote, updateQuoteStatus } from "./actions"
import { QuoteForm } from "./quote-form"
import { Check, X } from "lucide-react"

interface QuoteWithCustomer extends Quote {
  customer_name: string
}

interface QuotesClientProps {
  quotes: QuoteWithCustomer[]
  customers: Customer[]
  products: (Product & { tax_rate?: number })[]
  taxes: any[]
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 dark:bg-neutral-500/15 dark:text-neutral-300",
  accepted: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-400",
  rejected: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-400",
}

export function QuotesClient({ quotes, customers, products, taxes }: QuotesClientProps) {
  const router = useRouter()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedQuote, setSelectedQuote] = useState<QuoteWithCustomer | null>(null)

  const columns: ColumnDef<QuoteWithCustomer>[] = [
    {
      accessorKey: "quote_number",
      header: "Quote #",
      cell: ({ row }) => <span className="font-mono font-medium">{row.getValue("quote_number")}</span>,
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
        return formatCurrency(amount)
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        const quote = row.original

        return (
          <div className="flex items-center gap-2">
            <Badge className={statusColors[status] || ""} variant="secondary">
              {status.toUpperCase()}
            </Badge>
            {status === 'draft' && (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7 text-green-600 border-green-200 hover:bg-green-50 dark:text-green-400 dark:border-green-500/30 dark:hover:bg-green-500/15"
                  onClick={() => handleStatusChange(quote.id, 'accepted')}
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7 text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-500/15"
                  onClick={() => handleStatusChange(quote.id, 'rejected')}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"))
        return format(date, "dd/MM/yyyy")
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const quote = row.original
        return (
          <div className="flex justify-end gap-2">
            <Link href={`/dashboard/sales/quotes/${quote.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="View">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={`/dashboard/sales/quotes/${quote.id}/edit`}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
              onClick={() => {
                setSelectedQuote(quote)
                setDeleteDialogOpen(true)
              }}
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      },
    },
  ]

  async function handleDelete() {
    if (!selectedQuote) return

    const result = await deleteQuote(selectedQuote.id)
    if (result.success) {
      toast.success("Quote deleted successfully")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to delete quote")
    }
    setDeleteDialogOpen(false)
    setSelectedQuote(null)
  }

  async function handleStatusChange(id: number, status: string) {
    const result = await updateQuoteStatus(id, status)
    if (result.success) {
      toast.success(`Quote ${status === 'accepted' ? 'approved' : 'rejected'}`)
      router.refresh()
    } else {
      toast.error(result.error || "Failed to update status")
    }
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={quotes}
        searchKey="customer_name"
        searchPlaceholder="Search by customer..."
        filters={[
          {
            columnId: "customer_name",
            title: "Customer",
            options: Array.from(new Set(quotes.map((q) => q.customer_name))).map((name) => ({
              label: name,
              value: name,
            })),
          },
        ]}
      >
        <Button asChild>
          <Link href="/dashboard/sales/quotes/new">
            <Plus className="mr-2 h-4 w-4" />
            Create Quote
          </Link>
        </Button>
      </DataTable>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quote</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete Quote Q-{selectedQuote?.quote_number}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
