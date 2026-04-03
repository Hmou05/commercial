"use client"
import { format } from "date-fns"

import { useRouter } from "next/navigation"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Eye, Plus } from "lucide-react"
import type { PurchaseReturn } from "@/lib/types"

interface SupplierReturnsClientProps {
  returns: PurchaseReturn[]
  suppliers: { id: number; name: string }[]
}

export default function SupplierReturnsClient({ returns, suppliers }: SupplierReturnsClientProps) {
  const router = useRouter()

  const columns: ColumnDef<PurchaseReturn>[] = [
    {
      accessorKey: "return_number",
      header: "Return #",
      cell: ({ row }) => <span className="font-mono font-medium">{row.getValue("return_number")}</span>,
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
        const amount = Number.parseFloat(row.getValue("total_ttc") || "0")
        return amount.toLocaleString("en-US", { style: "currency", currency: "MAD" })
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = (row.getValue("status") as string) || "draft"
        const statusColors = {
          draft: "bg-gray-100 text-gray-800",
          validated: "bg-green-100 text-green-800",
        }
        return (
          <Badge className={statusColors[status as keyof typeof statusColors] || ""} variant="secondary">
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
      cell: ({ row }) => {
        const ret = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/purchase/returns/${ret.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={returns}
        searchKey="supplier_name"
        searchPlaceholder="Search by supplier..."
      >
        <Link href="/dashboard/purchase/returns/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Return
          </Button>
        </Link>
      </DataTable>
    </div>
  )
}
