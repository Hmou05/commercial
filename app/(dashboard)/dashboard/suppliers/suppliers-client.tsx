"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
import { MoreHorizontal, Plus, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type { Supplier } from "@/lib/types"
import { SupplierForm } from "./supplier-form"
import { deleteSupplier } from "./actions"
import { undoDelete } from "@/lib/undo-actions"

interface SuppliersClientProps {
  suppliers: Supplier[]
}

export function SuppliersClient({ suppliers }: SuppliersClientProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)

  const columns: ColumnDef<Supplier>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <span className="font-medium">{row.getValue("name")}</span>,
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => <span className="capitalize">{row.getValue("type")}</span>,
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => row.getValue("phone") || "-",
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => row.getValue("email") || "-",
    },
    {
      accessorKey: "ice",
      header: "ICE",
      cell: ({ row }) => row.getValue("ice") || "-",
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const supplier = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedSupplier(supplier)
                  setDialogOpen(true)
                }}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => {
                  setSelectedSupplier(supplier)
                  setDeleteDialogOpen(true)
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  async function handleDelete() {
    if (!selectedSupplier) return

    const result = await deleteSupplier(selectedSupplier.id)
    if (result.success) {
      const { id, tableName } = result as { id: string, tableName: string }
      toast.success("Fournisseur supprimé", {
        action: {
          label: "Annuler",
          onClick: async () => {
            const undoResult = await undoDelete(tableName, id)
            if (undoResult.success) {
              toast.success("Fournisseur restauré")
              router.refresh()
            } else {
              toast.error(undoResult.error || "Échec de la restauration")
            }
          }
        },
        duration: 5000
      })
      router.refresh()
    } else {
      toast.error(result.error || "Erreur lors de la suppression")
    }
    setDeleteDialogOpen(false)
    setSelectedSupplier(null)
  }

  return (
    <>
      <DataTable 
        columns={columns} 
        data={suppliers} 
        searchKey="name" 
        searchPlaceholder="Search suppliers..."
        filters={[
          {
            columnId: "type",
            title: "Type",
            options: [
              { label: "Personne", value: "person" },
              { label: "Entreprise", value: "enterprise" },
              { label: "Association", value: "association" }
            ]
          }
        ]}
      >
        <Button
          onClick={() => {
            setSelectedSupplier(null)
            setDialogOpen(true)
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Supplier
        </Button>
      </DataTable>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedSupplier ? "Edit Supplier" : "Add Supplier"}</DialogTitle>
          </DialogHeader>
          <SupplierForm
            supplier={selectedSupplier}
            onSuccess={() => {
              setDialogOpen(false)
              setSelectedSupplier(null)
              router.refresh()
            }}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Supplier</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{selectedSupplier?.name}&quot;? This action cannot be undone.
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
