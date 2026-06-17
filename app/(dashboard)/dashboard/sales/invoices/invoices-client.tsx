"use client"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { useAutoRefresh } from "@/app/providers/settings-context"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Plus, Eye, Pencil, Trash2, MoreVertical, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { deleteInvoice } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import { useState } from "react"
import type { SalesInvoice } from "@/lib/types"

import { DatePickerWithRange } from "@/components/ui/date-range-picker"
import { MonthYearPicker } from "@/components/ui/month-year-picker"
import { DateRange } from "react-day-picker"
import { isWithinInterval, startOfDay, endOfDay } from "date-fns"

const statuses = [
  { value: "all", label: "Tous" },
  { value: "unpaid", label: "Non payés" },
  { value: "partial", label: "Partiels" },
  { value: "paid", label: "Payés" },
  { value: "draft", label: "Brouillons" },
]

interface InvoicesClientProps {
  invoices: SalesInvoice[]
}

export function InvoicesClient({ invoices }: InvoicesClientProps) {
  const router = useRouter()
  useAutoRefresh()
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [monthFilter, setMonthFilter] = useState<string | undefined>()
  const [statusFilter, setStatusFilter] = useState("all")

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

  const displayData = statusFilter === "all"
    ? filteredInvoices
    : filteredInvoices.filter(i => i.status === statusFilter)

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
      toast.success("Facture supprimée")
      router.refresh()
    } else {
      toast.error(result.error || "Échec de la suppression de la facture")
    }
    setDeleteId(null)
  }

  const columns: ColumnDef<SalesInvoice>[] = [
    {
      accessorKey: "invoice_number",
      header: "N° Facture",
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
        return amount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })
      },
    },
    {
      id: "balance",
      header: "Solde",
      cell: ({ row }) => {
        const total = row.original.total_ttc
        const paid = row.original.amount_paid
        const balance = Math.round((total - paid) * 100) / 100

        return (
          <span className={balance > 0 ? "text-destructive font-medium" : "text-green-600"}>
            {balance.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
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
        const actionsId = `invoice-actions-${invoice.id}`

        return (
          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="size-7 hover:bg-muted"
              title="Voir"
              asChild
            >
              <Link href={`/dashboard/sales/invoices/${invoice.id}`}>
                <Eye className="size-3.5" />
              </Link>
            </Button>
            {isEditDisabled ? (
              <Button variant="ghost" size="icon" disabled className="size-7 text-gray-400 opacity-50" title="Modification impossible (paiements existants)">
                <Pencil className="size-3.5" />
              </Button>
            ) : (
              <Link href={`/dashboard/sales/invoices/${invoice.id}/edit`}>
                <Button variant="ghost" size="icon" className="size-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50" title="Modifier">
                  <Pencil className="size-3.5" />
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setDeleteId(invoice.id)
                setDeleteDialogOpen(true)
              }}
              disabled={isDeleteDisabled}
              title={isDeleteDisabled ? "Suppression impossible (paiements existants)" : "Supprimer"}
            >
              <Trash2 className={`size-3.5 ${isDeleteDisabled ? "opacity-50" : ""}`} />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7">
                  <MoreVertical className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[160px]">
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/invoices/${invoice.id}`} className="cursor-pointer">
                    <ExternalLink className="size-3.5 mr-2" />
                    Détails
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/invoices/${invoice.id}/edit`} className="cursor-pointer">Modifier</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/returns/new?invoice=${invoice.id}`} className="cursor-pointer">Créer un retour</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/payments/new?invoice=${invoice.id}`} className="cursor-pointer">Ajouter un paiement</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]

  return (
    <>
      <div className="flex items-center gap-1 bg-muted/50 p-0.5 rounded-lg w-fit mb-4">
        {statuses.map((s) => (
          <button
            key={s.value}
            data-active={statusFilter === s.value}
            className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors data-[active=true]:bg-background data-[active=true]:shadow-xs data-[active=true]:text-foreground text-muted-foreground hover:text-foreground"
            onClick={() => setStatusFilter(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={displayData}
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
          },
          {
            columnId: "status",
            title: "Status",
            options: [
              { label: "Payés", value: "paid" },
              { label: "Non payés", value: "unpaid" },
              { label: "Partiels", value: "partial" },
              { label: "Brouillons", value: "draft" },
            ],
          }
        ]}
        customFilters={customFiltersNode}
        onResetFilters={resetFilters}
        hasActiveFilters={!!monthFilter || !!dateRange}
      >
        <Button asChild size="sm" className="h-8">
          <Link href="/dashboard/sales/invoices/new">
            <Plus className="mr-1.5 size-3.5" />
            Nouvelle Facture
          </Link>
        </Button>
      </DataTable>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Supprimer la facture"
        description="Êtes-vous sûr de vouloir supprimer cette facture ? Cette action ne peut pas être annulée."
        confirmText="Supprimer"
        cancelText="Annuler"
      />
    </>
  )
}
