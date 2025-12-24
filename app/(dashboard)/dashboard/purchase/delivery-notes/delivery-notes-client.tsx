"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Eye } from "lucide-react"

interface DeliveryNoteWithDetails {
  id: string
  delivery_note_number: string
  supplier_id: string
  supplier_name: string
  total_ttc: number
  status: string
  created_at: string
}

interface SupplierDeliveryNotesClientProps {
  deliveryNotes: DeliveryNoteWithDetails[]
}

export function SupplierDeliveryNotesClient({ deliveryNotes }: SupplierDeliveryNotesClientProps) {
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
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/dashboard/purchase/delivery-notes/${row.original.id}`}>
            <Eye className="mr-2 h-4 w-4" />
            View
          </Link>
        </Button>
      ),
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
