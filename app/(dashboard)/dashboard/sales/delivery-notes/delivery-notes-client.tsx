"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Eye, Pencil, Trash2 } from "lucide-react"
import { deleteDeliveryNote } from "./actions"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface DeliveryNoteWithDetails {
  id: string
  delivery_note_number: string
  customer_id: string
  customer_name: string
  total_ttc: number
  status: string
  created_at: string
}

interface DeliveryNotesClientProps {
  deliveryNotes: DeliveryNoteWithDetails[]
}

export function DeliveryNotesClient({ deliveryNotes }: DeliveryNotesClientProps) {
  const router = useRouter()

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this delivery note?")) return

    const result = await deleteDeliveryNote(id)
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
        return date.toLocaleDateString()
      },
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild title="View">
            <Link href={`/dashboard/sales/delivery-notes/${row.original.id}`}>
              <Eye className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild title="Edit" className="text-blue-600">
            <Link href={`/dashboard/sales/delivery-notes/${row.original.id}/edit`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleDelete(row.original.id)}
            title="Delete"
            className="text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="flex justify-end">
        <Button asChild>
          <Link href="/dashboard/sales/delivery-notes/new">
            <Plus className="mr-2 h-4 w-4" />
            New Delivery Note
          </Link>
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={deliveryNotes}
        searchKey="customer_name"
        searchPlaceholder="Search by customer..."
      />
    </>
  )
}
