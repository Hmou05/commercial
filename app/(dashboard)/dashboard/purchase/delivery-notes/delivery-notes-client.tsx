"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Eye, Pencil, Trash2 } from "lucide-react"
import { deleteSupplierDeliveryNote } from "./actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface DeliveryNoteWithDetails {
  id: string
  delivery_note_number: string
  supplier_id: string
  supplier_name: string
  total_ttc: number
  total: number
  status: string
  created_at: string
  invoiced_count?: number
  unpaid_invoice_count?: number
}

interface SupplierDeliveryNotesClientProps {
  deliveryNotes: DeliveryNoteWithDetails[]
}

export function SupplierDeliveryNotesClient({ deliveryNotes }: SupplierDeliveryNotesClientProps) {
  const router = useRouter()

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this delivery note?")) return

    const result = await deleteSupplierDeliveryNote(id)
    if (result.success) {
      toast.success("Delivery note deleted")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to delete delivery note")
    }
  }

  const columns: ColumnDef<DeliveryNoteWithDetails>[] = [
    {
      accessorKey: "delivery_note_number",
      header: "DN #",
      cell: ({ row }) => <span className="font-mono font-medium">{row.getValue("delivery_note_number")}</span>,
    },
    {
      accessorKey: "supplier_name",
      header: "Supplier",
      cell: ({ row }) => <span className="font-medium">{row.getValue("supplier_name")}</span>,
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
        const isReceived = status === "received"
        return (
          <Badge
            variant={isReceived ? "default" : "secondary"}
            className={isReceived ? "bg-green-100 text-green-800 hover:bg-green-100" : ""}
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
        const dn = row.original
        const isDeleteDisabled = Number(dn.invoiced_count) > 0
        const isEditDisabled = Number(dn.invoiced_count) > 0 && Number(dn.unpaid_invoice_count) === 0

        return (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild title="View">
              <Link href={`/dashboard/purchase/delivery-notes/${dn.id}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              asChild={!isEditDisabled}
              disabled={isEditDisabled}
              title={isEditDisabled ? "Cannot edit invoiced delivery note" : "Edit"}
              className="text-blue-600 hover:text-blue-800"
            >
              {isEditDisabled ? (
                <Pencil className="h-4 w-4 opacity-50" />
              ) : (
                <Link href={`/dashboard/purchase/delivery-notes/${dn.id}/edit`}>
                  <Pencil className="h-4 w-4" />
                </Link>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(dn.id)}
              disabled={isDeleteDisabled}
              title={isDeleteDisabled ? "Cannot delete invoiced delivery note" : "Delete"}
              className="text-destructive hover:text-red-700"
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
      <div className="flex justify-end">
        <Button asChild>
          <Link href="/dashboard/purchase/delivery-notes/new">
            <Plus className="mr-2 h-4 w-4" />
            New Delivery Note
          </Link>
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={deliveryNotes}
        searchKey="supplier_name"
        searchPlaceholder="Search by supplier..."
      />
    </>
  )
}
