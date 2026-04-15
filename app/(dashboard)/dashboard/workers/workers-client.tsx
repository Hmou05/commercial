"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus, Pencil, Trash2, Mail, Phone, Calendar } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { deleteWorker } from "./actions"
import { toast } from "sonner"
import { WorkerForm } from "./worker-form"

interface WorkersClientProps {
  initialWorkers: any[]
}

export function WorkersClient({ initialWorkers }: WorkersClientProps) {
  const [workers, setWorkers] = useState(initialWorkers)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [selectedWorker, setSelectedWorker] = useState<any | null>(null)

  const handleOpenNew = () => {
    setSelectedWorker(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (worker: any) => {
    setSelectedWorker(worker)
    setIsFormOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this worker?")) return

    const result = await deleteWorker(id)
    if (result.success) {
      toast.success("Worker deleted successfully")
      setWorkers(workers.filter((w) => w.id !== id))
    } else {
      toast.error(result.error || "Failed to delete worker")
    }
  }

  const onSaved = () => {
    setIsFormOpen(false)
    window.location.reload()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">All Staff ({workers.length})</h3>
        <Button onClick={handleOpenNew} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="mr-2 h-4 w-4" /> Add Worker
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-slate-900 border-b">
              <TableRow>
                <TableHead>Worker</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Salary</TableHead>
                <TableHead className="w-[100px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No workers found.
                  </TableCell>
                </TableRow>
              ) : (
                workers.map((worker) => (
                  <TableRow key={worker.id} className="cursor-pointer hover:bg-slate-50/50">
                    <TableCell>
                      <div className="font-semibold">{worker.first_name} {worker.last_name}</div>
                      {worker.hire_date && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Calendar className="h-3 w-3" /> {new Date(worker.hire_date).toLocaleDateString()}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm space-y-1">
                        {worker.email && <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {worker.email}</div>}
                        {worker.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3" /> {worker.phone}</div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{worker.role || "N/A"}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={worker.status === 'active' ? 'default' : 'secondary'} className={worker.status === 'active' ? 'bg-green-100 text-green-800' : ''}>
                        {worker.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium text-slate-700 dark:text-slate-300">
                      {formatCurrency(Number(worker.salary))}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(worker)}>
                          <Pencil className="h-4 w-4 text-blue-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(worker.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <WorkerForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
        initialData={selectedWorker} 
        onSaved={onSaved} 
      />
    </div>
  )
}
