"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { WorkerForm } from "./worker-form"
import { deleteWorker } from "./actions"
import { undoDelete } from "@/lib/undo-actions"
import { toast } from "sonner"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

import type { Worker } from "@/lib/types"

interface WorkersClientProps {
  workers: Worker[]
}

export function WorkersClient({ workers: initialWorkers }: WorkersClientProps) {
  const router = useRouter()
  const [workers, setWorkers] = useState(initialWorkers)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const columns: ColumnDef<Worker>[] = [
    {
      accessorKey: "first_name",
      header: "First Name",
      cell: ({ row }) => <span className="font-medium">{row.original.first_name}</span>,
    },
    {
      accessorKey: "last_name",
      header: "Last Name",
      cell: ({ row }) => <span className="font-medium">{row.original.last_name}</span>,
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => row.original.email || "—",
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => row.original.phone || "—",
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => row.original.role || "—",
    },
    {
      accessorKey: "salary",
      header: "Salary",
      cell: ({ row }) => (row.original.salary ? `${row.original.salary.toFixed(2)}` : "—"),
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={() => handleEdit(row.original)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={() => {
              setDeleteId(row.original.id)
              setDeleteDialogOpen(true)
            }}
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  const handleEdit = (worker: Worker) => {
    setEditingWorker(worker)
    setDialogOpen(true)
  }

  const handleAdd = () => {
    setEditingWorker(null)
    setDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteId) return

    const result = await deleteWorker(deleteId)
    if (result.success) {
      const { id, tableName } = result as { id: number, tableName: string }
      toast.success("Ouvrier supprimé", {
        action: {
          label: "Annuler",
          onClick: async () => {
            const undoResult = await undoDelete(tableName, id)
            if (undoResult.success) {
              toast.success("Ouvrier restauré")
              setWorkers(prev => [...prev]) // This might need a better refresh if workers is local state
              router.refresh()
            } else {
              toast.error(undoResult.error || "Échec de la restauration")
            }
          }
        },
        duration: 5000
      })
      setWorkers(workers.filter((w) => w.id !== deleteId))
    } else {
      toast.error(result.error || "Erreur lors de la suppression")
    }
    setDeleteId(null)
  }

  const handleSuccess = () => {
    setDialogOpen(false)
    setEditingWorker(null)
    router.refresh()
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={workers}
        searchKey="last_name"
        searchPlaceholder="Search by last name..."
      >
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Worker
        </Button>
      </DataTable>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingWorker ? "Edit Worker" : "Add Worker"}</DialogTitle>
          </DialogHeader>
          <WorkerForm worker={editingWorker} onSuccess={handleSuccess} onCancel={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Delete Worker"
        description="Are you sure you want to delete this worker? This action cannot be undone."
      />
    </>
  )
}
