"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Eye, Pencil, Trash2, Receipt, MoreVertical } from "lucide-react"
import { deleteDeliveryNote } from "./actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import { useState } from "react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

import { DatePickerWithRange } from "@/components/ui/date-range-picker"
import { DateRange } from "react-day-picker"
import { isWithinInterval, startOfDay, endOfDay } from "date-fns"

interface DeliveryNoteWithDetails {
  id: number
  delivery_note_number: string
  customer_id: number
  customer_name: string
  total_ttc: number
  status: string
  created_at: string
  invoiced_count?: number
  unpaid_invoice_count?: number
  invoiced?: boolean
}

interface DeliveryNotesClientProps {
  deliveryNotes: DeliveryNoteWithDetails[]
}

export function DeliveryNotesClient({ deliveryNotes }: DeliveryNotesClientProps) {
  const router = useRouter()

  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()


  const filteredNotes = deliveryNotes.filter(dn => {
    if (dateRange?.from) {
      const dnDate = new Date(dn.created_at)
      if (dateRange.to) {
        return isWithinInterval(dnDate, { start: startOfDay(dateRange.from), end: endOfDay(dateRange.to) })
      }
      return dnDate >= startOfDay(dateRange.from)
    }
    return true
  })

  const handleDelete = async () => {
    if (!deleteId) return

    const result = await deleteDeliveryNote(deleteId)
    if (result.success) {
      toast.success("Delivery note deleted")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to delete delivery note")
    }
    setDeleteId(null)
  }

  const columns: ColumnDef<DeliveryNoteWithDetails>[] = [
    {
      accessorKey: "delivery_note_number",
      header: "DN #",
      cell: ({ row }) => <span className="font-mono font-medium">{row.getValue("delivery_note_number")}</span>,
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
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        const isValidated = status === "validated"
        return (
          <Badge
            variant={isValidated ? "default" : "secondary"}
            className={isValidated ? "bg-green-100 text-green-800 hover:bg-green-100" : ""}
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
        const dn = row.original
        const isDeleteDisabled = Number(dn.invoiced_count) > 0
        const isEditDisabled = Number(dn.invoiced_count) > 0 && Number(dn.unpaid_invoice_count) === 0

        return (
          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Link href={`/dashboard/sales/delivery-notes/${dn.id}`}>
              <Button variant="ghost" size="icon" className="size-7 hover:bg-muted" title="View">
                <Eye className="size-3.5" />
              </Button>
            </Link>
            {isEditDisabled ? (
              <Button variant="ghost" size="icon" disabled className="size-7 text-gray-400 opacity-50" title="Cannot edit invoiced delivery note">
                <Pencil className="size-3.5" />
              </Button>
            ) : (
              <Link href={`/dashboard/sales/delivery-notes/${dn.id}/edit`}>
                <Button variant="ghost" size="icon" className="size-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50" title="Edit">
                  <Pencil className="size-3.5" />
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setDeleteId(dn.id)
                setDeleteDialogOpen(true)
              }}
              disabled={isDeleteDisabled}
              title={isDeleteDisabled ? "Cannot delete invoiced delivery note" : "Delete"}
            >
              <Trash2 className={`size-3.5 ${isDeleteDisabled ? "opacity-50" : ""}`} />
            </Button>
            {dn.status === 'validated' && !dn.invoiced && (
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                title="Convert to Invoice"
                onClick={async () => {
                  try {
                    const { createInvoiceFromDeliveryNote } = await import("../invoices/actions")
                    const result = await createInvoiceFromDeliveryNote(dn.id)
                    if (result.success) {
                      toast.success("Converted to Invoice")
                      router.push(`/dashboard/sales/invoices/${result.id}`)
                    } else {
                      toast.error(result.error || "Conversion failed")
                    }
                  } catch (err) {
                    toast.error("Error converting")
                  }
                }}
              >
                <Receipt className="size-3.5" />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7">
                  <MoreVertical className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[160px]">
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/delivery-notes/${dn.id}/edit`} className="cursor-pointer">Edit</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]

  const statuses = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "invoiced", label: "Invoiced" },
  ]

  const [statusFilter, setStatusFilter] = useState("all")

  const displayData = statusFilter === "all"
    ? filteredNotes
    : statusFilter === "invoiced"
      ? filteredNotes.filter((d) => d.invoiced)
      : filteredNotes.filter((d) => !d.invoiced)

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
        searchPlaceholder="Search by customer..."
        filters={[
          {
            columnId: "customer_name",
            title: "Customer",
            options: Array.from(new Set(filteredNotes.map((d) => d.customer_name))).map((name) => ({
              label: name,
              value: name,
            })),
          },
        ]}
        customFilters={<DatePickerWithRange date={dateRange} setDate={setDateRange} />}
        onResetFilters={() => setDateRange(undefined)}
        hasActiveFilters={!!dateRange}
      >
        <Button asChild size="sm" className="h-8">
          <Link href="/dashboard/sales/delivery-notes/new">
            <Plus className="mr-1.5 size-3.5" />
            New Delivery Note
          </Link>
        </Button>
      </DataTable>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Delete Delivery Note"
        description="Are you sure you want to delete this delivery note? This action cannot be undone."
      />
    </>
  )
}
