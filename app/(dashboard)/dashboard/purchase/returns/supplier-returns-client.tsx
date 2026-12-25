"use client"
import { formatCurrency } from "@/lib/utils"
import { format } from "date-fns"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Eye, Plus, CheckCircle2, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import type { PurchaseReturn } from "@/lib/types"
import { validateSupplierReturn, cancelSupplierReturnValidation } from "./actions"

interface SupplierReturnsClientProps {
  returns: PurchaseReturn[]
  suppliers: { id: string; name: string }[]
}

export default function SupplierReturnsClient({ returns, suppliers }: SupplierReturnsClientProps) {
  const router = useRouter()
  const [pendingValidation, setPendingValidation] = useState(false)

  const handleValidate = async (id: string) => {
    setPendingValidation(true)
    try {
      const result = await validateSupplierReturn(id)
      if (result.success) {
        toast.success("Retour validÃ© â€” stock mis Ã  jour")
        router.refresh()
      } else {
        toast.error(result.error || "Erreur lors de la validation")
      }
    } catch (e) {
      toast.error("Erreur")
    }
    setPendingValidation(false)
  }

  const handleCancelValidation = async (id: string) => {
    setPendingValidation(true)
    try {
      const result = await cancelSupplierReturnValidation(id)
      if (result.success) {
        toast.success("Validation annulÃ©e â€” stock rÃ©tabli")
        router.refresh()
      } else {
        toast.error(result.error || "Erreur lors de l'annulation")
      }
    } catch (e) {
      toast.error("Erreur")
    }
    setPendingValidation(false)
  }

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
        return formatCurrency(amount)
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = (row.getValue("status") as string) || "draft"
        const statusColors = {
          draft: "bg-gray-100 text-gray-800 dark:bg-neutral-500/15 dark:text-neutral-300",
          validated: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-400",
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
              {(row.original as any).status !== "validated" && (
                <DropdownMenuItem
                  disabled={pendingValidation}
                  onSelect={() => handleValidate(ret.id)}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Valider (met Ã  jour le stock)
                </DropdownMenuItem>
              )}
              {(row.original as any).status === "validated" && (
                <DropdownMenuItem
                  disabled={pendingValidation}
                  onSelect={() => handleCancelValidation(ret.id)}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Annuler la validation
                </DropdownMenuItem>
              )}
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
