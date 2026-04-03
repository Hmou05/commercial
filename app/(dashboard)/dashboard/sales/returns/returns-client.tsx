"use client"
import { format } from "date-fns"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Eye, Plus, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type { SalesReturn } from "@/lib/types"
import { deleteReturn } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

interface ReturnsClientProps {
  returns: SalesReturn[]
  customers: { id: number; name: string }[]
}

export default function ReturnsClient({ returns, customers }: ReturnsClientProps) {
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const handleDelete = async () => {
    if (!deleteId) return
    // Assuming deleteReturn is imported or available (I need to import it)
    // Wait, I need to add the import to the top of the file too.
    // Since I am replacing the whole function, I can't add imports easily without replacing the whole file or doing another step.
    // I will replace the component content first.
    // I will use a separate step for imports if needed, but here I can try to be clever or just do a big replace if I knew the imports.
    // The imports are at the top.

    // Let's just do the columns and return first, then I'll fix imports.

    try {
      const result = await deleteReturn(deleteId)
      if (result.success) {
        toast.success("Retour supprimé")
        router.refresh()
      } else {
        toast.error("Erreur lors de la suppression")
      }
    } catch (e) {
      toast.error("Erreur")
    }
    setDeleteId(null)
  }

  const columns: ColumnDef<SalesReturn>[] = [
    {
      accessorKey: "return_number",
      header: "N° Retour",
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
        return amount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })
      },
    },
    {
      accessorKey: "status",
      header: "Statut",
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
            <Link href={`/dashboard/sales/returns/${ret.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="Voir">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={`/dashboard/sales/returns/${ret.id}/edit`}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                title="Modifier"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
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
        description="Êtes-vous sûr de vouloir supprimer ce retour ? Cette action est irréversible."
      />
    </div>
  )
}
