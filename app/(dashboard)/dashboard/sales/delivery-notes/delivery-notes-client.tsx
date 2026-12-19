"use client"

import { formatCurrency } from "@/lib/utils"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Eye, Pencil, Trash2, Receipt } from "lucide-react"
import { deleteDeliveryNote } from "./actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TabCount } from "@/components/ui/tab-count"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import { useState } from "react"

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

  const counts = {
    all: filteredNotes.length,
    pending: filteredNotes.filter((d) => !d.invoiced).length,
    invoiced: filteredNotes.filter((d) => d.invoiced).length,
  }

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
        return formatCurrency(amount)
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
            className={isValidated ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-500/15 dark:text-green-400 dark:hover:bg-green-500/15" : ""}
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
          <div className="flex justify-end gap-2">
            <Link href={`/dashboard/sales/delivery-notes/${dn.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="View">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            {isEditDisabled ? (
              <Button
                variant="ghost"
                size="icon"
                disabled
                className="h-8 w-8 text-gray-400 opacity-50"
                title="Cannot edit invoiced delivery note"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            ) : (
              <Link href={`/dashboard/sales/delivery-notes/${dn.id}/edit`}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                  title="Edit"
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
                setDeleteId(dn.id)
                setDeleteDialogOpen(true)
              }}
              disabled={isDeleteDisabled}
              title={isDeleteDisabled ? "Cannot delete invoiced delivery note" : "Delete"}
            >
              <Trash2 className={`h-4 w-4 ${isDeleteDisabled ? "opacity-50" : ""}`} />
            </Button>
            {dn.status === 'validated' && !dn.invoiced && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-500/15"
                title="Convert to Invoice"
                onClick={async () => {
                  if (confirm("Convert this delivery note to an invoice?")) {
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
                  }
                }}
              >
                < Receipt className="h-4 w-4" />
              </Button>
            )}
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
              All <TabCount value={counts.all} />
            </TabsTrigger>
            <TabsTrigger value="pending">
              Pending <TabCount value={counts.pending} />
            </TabsTrigger>
            <TabsTrigger value="invoiced">
              Invoiced <TabCount value={counts.invoiced} />
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredNotes}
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
            <Button asChild size="sm">
              <Link href="/dashboard/sales/delivery-notes/new">
                <Plus className="mr-2 h-4 w-4" />
                New Delivery Note
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="pending" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredNotes.filter((d) => !d.invoiced)}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
            customFilters={<DatePickerWithRange date={dateRange} setDate={setDateRange} />}
            onResetFilters={() => setDateRange(undefined)}
            hasActiveFilters={!!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/delivery-notes/new">
                <Plus className="mr-2 h-4 w-4" />
                New Delivery Note
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="invoiced" className="space-y-4">
          <DataTable
            columns={columns}
            data={filteredNotes.filter((d) => d.invoiced)}
            searchKey="customer_name"
            searchPlaceholder="Search by customer..."
            customFilters={<DatePickerWithRange date={dateRange} setDate={setDateRange} />}
            onResetFilters={() => setDateRange(undefined)}
            hasActiveFilters={!!dateRange}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/sales/delivery-notes/new">
                <Plus className="mr-2 h-4 w-4" />
                New Delivery Note
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
      </Tabs>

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
