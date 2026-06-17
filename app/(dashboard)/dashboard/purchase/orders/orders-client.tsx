"use client"
import { format } from "date-fns"

import { useState } from "react"
import { useRouter } from "next/navigation"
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
import { MoreHorizontal, Plus, Eye, Trash2, Pencil } from "lucide-react"
import { toast } from "sonner"
import type { PurchaseOrder } from "@/lib/types"
import { deleteOrder, updateOrderStatus } from "./actions"
import { Check, X } from "lucide-react"

interface OrderWithSupplier extends PurchaseOrder {
  supplier_name: string
}

interface OrdersClientProps {
  orders: OrderWithSupplier[]
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800",
  sent: "bg-blue-100 text-blue-800",
  confirmed: "bg-green-100 text-green-800",
  received: "bg-purple-100 text-purple-800",
  cancelled: "bg-red-100 text-red-800",
}

export function OrdersClient({ orders }: OrdersClientProps) {
  const router = useRouter()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<OrderWithSupplier | null>(null)

  const columns: ColumnDef<OrderWithSupplier>[] = [
    {
      accessorKey: "order_number",
      header: "Order #",
      cell: ({ row }) => <span className="font-mono font-medium">{row.getValue("order_number")}</span>,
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
        const order = row.original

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
                  className="h-7 w-7 text-green-600 border-green-200 hover:bg-green-50"
                  onClick={() => handleStatusChange(order.id, 'confirmed')}
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7 text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => handleStatusChange(order.id, 'cancelled')}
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
        const order = row.original
        return (
          <div className="flex justify-end gap-2">
            <Link href={`/dashboard/purchase/orders/${order.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="View">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={`/dashboard/purchase/orders/${order.id}/edit`}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setSelectedOrder(order)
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
    if (!selectedOrder) return

    const result = await deleteOrder(selectedOrder.id)
    if (result.success) {
      toast.success("Order deleted successfully")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to delete order")
    }
    setDeleteDialogOpen(false)
    setSelectedOrder(null)
  }

  async function handleStatusChange(id: number, status: 'draft' | 'ordered' | 'received' | 'confirmed' | 'cancelled') {
    const result = await updateOrderStatus(id, status)
    if (result.success) {
      toast.success(`Order ${status}`)
      router.refresh()
    } else {
      toast.error(result.error || "Failed to update status")
    }
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={orders}
        searchKey="supplier_name"
        searchPlaceholder="Search by supplier..."
        filters={[
          {
            columnId: "supplier_name",
            title: "Supplier",
            options: Array.from(new Set(orders.map((o) => o.supplier_name))).map((name) => ({
              label: name,
              value: name,
            })),
          },
        ]}
      >
        <Button asChild>
          <Link href="/dashboard/purchase/orders/new">
            <Plus className="mr-2 h-4 w-4" />
            New Order
          </Link>
        </Button>
      </DataTable>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete Order PO-{selectedOrder?.order_number}? This action cannot be undone.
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
