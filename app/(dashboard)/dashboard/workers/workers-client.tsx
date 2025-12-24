"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plus, Pencil, Trash2, Search } from "lucide-react"
import { WorkerForm } from "./worker-form"
import { deleteWorker } from "./actions"
import { toast } from "sonner"
import { formatDate } from "@/lib/date-utils"

import type { Worker } from "@/lib/types"

interface WorkersClientProps {
  workers: Worker[]
}

export function WorkersClient({ workers: initialWorkers }: WorkersClientProps) {
  const router = useRouter()
  const [workers, setWorkers] = useState(initialWorkers)
  const [searchQuery, setSearchQuery] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null)

  const filteredWorkers = workers.filter((worker) => {
    const fullName = `${worker.first_name} ${worker.last_name}`.toLowerCase()
    return (
      fullName.includes(searchQuery.toLowerCase()) ||
      worker.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      worker.role?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  const handleEdit = (worker: Worker) => {
    setEditingWorker(worker)
    setDialogOpen(true)
  }

  const handleAdd = () => {
    setEditingWorker(null)
    setDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this worker?")) return

    const result = await deleteWorker(id)
    if (result.success) {
      toast.success("Worker deleted successfully")
      setWorkers(workers.filter((w) => w.id !== id))
    } else {
      toast.error(result.error || "Failed to delete worker")
    }
  }

  const handleSuccess = () => {
    setDialogOpen(false)
    setEditingWorker(null)
    router.refresh()
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search workers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Worker
        </Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Salary</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredWorkers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No workers found
                </TableCell>
              </TableRow>
            ) : (
              filteredWorkers.map((worker) => (
                <TableRow key={worker.id}>
                  <TableCell className="font-medium">
                    {worker.first_name} {worker.last_name}
                  </TableCell>
                  <TableCell>{worker.email || "—"}</TableCell>
                  <TableCell>{worker.phone || "—"}</TableCell>
                  <TableCell>{worker.role || "—"}</TableCell>
                  <TableCell>{worker.salary ? `${worker.salary.toFixed(2)}` : "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(worker)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(worker.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingWorker ? "Edit Worker" : "Add Worker"}</DialogTitle>
          </DialogHeader>
          <WorkerForm worker={editingWorker} onSuccess={handleSuccess} onCancel={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  )
}
