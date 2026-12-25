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
import { Eye, Plus, Pencil, Trash2, CheckCircle2, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import type { SalesReturn } from "@/lib/types"
import { deleteReturn, validateReturn, cancelReturnValidation } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

interface ReturnsClientProps {
  returns: SalesReturn[]
  customers: { id: string; name: string }[]
}

export default function ReturnsClient({ returns, customers }: ReturnsClientProps) {
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const [pendingValidation, setPendingValidation] = useState(false)

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      const result = await deleteReturn(deleteId)
      if (result.success) {
        toast.success("Retour supprimÃ©")
        router.refresh()
      } else {
        toast.error("Erreur lors de la suppression")
      }
    } catch (e) {
      toast.error("Erreur")
    }
    setDeleteId(null)
  }

  const handleValidate = async (id: string) => {
    setPendingValidation(true)
    try {
      const result = await validateReturn(id)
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
      const result = await cancelReturnValidation(id)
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

  const columns: ColumnDef<SalesReturn>[] = [
    {
      accessorKey: "return_number",
      header: "NÂ° Retour",
      cell: ({ row }) => <span className="font-mono font-medium">RET-{row.getValue("return_number")}</span>,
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
        const amount = Number.parseFloat(row.getValue("total_ttc") || "0")
        return formatCurrency(amount)
      },
    },
    {
      accessorKey: "status",
      header: "Statut",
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
        return date.toLocaleDateString("fr-FR")
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const ret = row.original
        return (
          <div className="flex justify-end gap-2">
            {(row.original as any).status !== "validated" && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-green-700 hover:text-green-800 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-500/15"
                disabled={pendingValidation}
                onClick={() => handleValidate(ret.id)}
                title="Valider (met Ã  jour le stock)"
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            )}
            {(row.original as any).status === "validated" && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-500/15"
                disabled={pendingValidation}
                onClick={() => handleCancelValidation(ret.id)}
                title="Annuler la validation"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
            <Link href={`/dashboard/sales/returns/${ret.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="Voir">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={`/dashboard/sales/returns/${ret.id}/edit`}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                title="Modifier"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
              onClick={() => {
                setDeleteId(ret.id)
                setDeleteDialogOpen(true)
              }}
              title="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={returns}
        searchKey="customer_name"
        searchPlaceholder="Rechercher par client..."
      >
        <Link href="/dashboard/sales/returns/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau Retour
          </Button>
        </Link>
      </DataTable>
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Supprimer le retour"
        description="ÃŠtes-vous sÃ»r de vouloir supprimer ce retour ? Cette action est irrÃ©versible."
      />
    </div>
  )
}
