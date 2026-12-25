"use client"
import { formatCurrency } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { useAutoRefresh } from "@/app/providers/settings-context"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Eye, CreditCard, Pencil, Trash2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TabCount } from "@/components/ui/tab-count"
import { toast } from "sonner"
import { deleteInvoice } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import { useState } from "react"
import type { SalesInvoice } from "@/lib/types"

import { DatePickerWithRange } from "@/components/ui/date-range-picker"
import { MonthYearPicker } from "@/components/ui/month-year-picker"
import { DateRange } from "react-day-picker"
import { isWithinInterval, startOfDay, endOfDay } from "date-fns"

interface InvoicesClientProps {
  invoices: SalesInvoice[]
}

export function InvoicesClient({ invoices }: InvoicesClientProps) {
  const router = useRouter()
  useAutoRefresh()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [monthFilter, setMonthFilter] = useState<string | undefined>()

  const filteredInvoices = invoices.filter(inv => {
    const invDate = new Date(inv.created_at)
    if (monthFilter) {
        if (format(invDate, "yyyy-MM") !== monthFilter) return false
    }
    if (dateRange?.from) {
      if (dateRange.to) {
        if (!isWithinInterval(invDate, { start: startOfDay(dateRange.from), end: endOfDay(dateRange.to) })) return false
      } else {
        if (invDate < startOfDay(dateRange.from)) return false
      }
    }
    return true
  })

  const counts = {
    all: filteredInvoices.length,
    unpaid: filteredInvoices.filter((i) => i.status === "unpaid").length,
    partial: filteredInvoices.filter((i) => i.status === "partial").length,
    paid: filteredInvoices.filter((i) => i.status === "paid").length,
    draft: filteredInvoices.filter((i) => i.status === "draft").length,
  }

  const resetFilters = () => {
    setDateRange(undefined)
    setMonthFilter(undefined)
  }

  const customFiltersNode = (
    <div className="flex items-center gap-2">
      <MonthYearPicker value={monthFilter} onChange={setMonthFilter} />
      <DatePickerWithRange date={dateRange} setDate={setDateRange} />
    </div>
  )

  const handleDelete = async () => {
    if (!deleteId) return
    const result = await deleteInvoice(deleteId)
    if (result.success) {
      toast.success("Facture supprimÃ©e")
      router.refresh()
    } else {
      toast.error(result.error || "Ã‰chec de la suppression de la facture")
    }
    setDeleteId(null)
  }

  const columns: ColumnDef<SalesInvoice>[] = [
    {
      accessorKey: "invoice_number",
      header: "NÂ° Facture",
      cell: ({ row }) => <span className="font-mono font-medium">FA-{row.getValue("invoice_number")}</span>,
    },
    {
      accessorKey: "customer_name",
      header: "Client",
      cell: ({ row }) => <span className="font-medium">{row.getValue("customer_name")}</span>,
    },
    {
      accessorKey: "total_ttc",
      header: "Montant",
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("total_ttc"))
        return formatCurrency(amount)
      },
    },
    {
      id: "balance",
      header: "Solde",
      cell: ({ row }) => {
        const total = row.original.total_ttc
        const paid = row.original.amount_paid
        // Fix floating point errors and handle negative zero
        const balance = Math.round((total - paid) * 100) / 100

        return (
          <span className={balance > 0 ? "text-destructive font-medium" : "text-green-600"}>
            {formatCurrency(balance)}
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
                ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-500/15 dark:text-green-400 dark:hover:bg-green-500/15"
                : "bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-400 dark:hover:bg-amber-500/15"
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
        return format(date, "dd/MM/yyyy")
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const invoice = row.original
        const isEditDisabled = Number(invoice.payment_count) > 0
        const isDeleteDisabled = Number(invoice.payment_count) > 0

        return (
          <div className="flex justify-end gap-2">
            <Link href={`/dashboard/sales/invoices/${invoice.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="Voir">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            {isEditDisabled ? (
              <Button
                variant="ghost"
                size="icon"
                disabled
                className="h-8 w-8 text-gray-400 opacity-50"
                title="Modification impossible (paiements existants)"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            ) : (
              <Link href={`/dashboard/sales/invoices/${invoice.id}/edit`}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                  title="Modifier"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
              onClick={() => {
                setDeleteId(invoice.id)
                setDeleteDialogOpen(true)
              }}
              disabled={isDeleteDisabled}
              title={isDeleteDisabled ? "Suppression impossible (paiements existants)" : "Supprimer"}
            >
              <Trash2 className={`h-4 w-4 ${isDeleteDisabled ? "opacity-50" : ""}`} />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <>
      <Tabs defaultValue="all" className="space-y-4">
        <div className="mb-4">
          <TabsList className="h-10 w-fit">
            <TabsTrigger value="all">
              Tous <TabCount value={counts.all} />
            </TabsTrigger>
            <TabsTrigger value="unpaid">
              Non payÃ©s <TabCount value={counts.unpaid} />
            </TabsTrigger>
            <TabsTrigger value="partial">
              Partiels <TabCount value={counts.partial} />
            </TabsTrigger>
            <TabsTrigger value="paid">
              PayÃ©s <TabCount value={counts.paid} />
            </TabsTrigger>
            <TabsTrigger value="draft">
              Brouillons <TabCount value={counts.draft} />
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredInvoices}
            searchKey="customer_name"
            searchPlaceholder="Rechercher par client..."
            filters={[
              {
                columnId: "customer_name",
                title: "Client",
                options: Array.from(new Set(filteredInvoices.map((i) => i.customer_name))).map((name) => ({
                  label: name,
                  value: name,
                })),
              }
            ]}
            customFilters={customFiltersNode}
            onResetFilters={resetFilters}
            hasActiveFilters={!!monthFilter || !!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="unpaid" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredInvoices.filter((i) => i.status === "unpaid")}
            searchKey="customer_name"
            searchPlaceholder="Rechercher par client..."
            customFilters={customFiltersNode}
            onResetFilters={resetFilters}
            hasActiveFilters={!!monthFilter || !!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="partial" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredInvoices.filter((i) => i.status === "partial")}
            searchKey="customer_name"
            searchPlaceholder="Rechercher par client..."
            customFilters={customFiltersNode}
            onResetFilters={resetFilters}
            hasActiveFilters={!!monthFilter || !!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="paid" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredInvoices.filter((i) => i.status === "paid")}
            searchKey="customer_name"
            searchPlaceholder="Rechercher par client..."
            customFilters={customFiltersNode}
            onResetFilters={resetFilters}
            hasActiveFilters={!!monthFilter || !!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="draft" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredInvoices.filter((i) => i.status === "draft")}
            searchKey="customer_name"
            searchPlaceholder="Rechercher par client..."
            customFilters={customFiltersNode}
            onResetFilters={resetFilters}
            hasActiveFilters={!!monthFilter || !!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
      </Tabs>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Supprimer la facture"
        description="ÃŠtes-vous sÃ»r de vouloir supprimer cette facture ? Cette action ne peut pas Ãªtre annulÃ©e."
        confirmText="Supprimer"
        cancelText="Annuler"
      />
    </>
  )
}
