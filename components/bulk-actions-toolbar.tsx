"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Download, Trash2, CheckCircle, XCircle, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"
import { exportToCSV } from "@/lib/export-service"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

interface BulkActionsToolbarProps {
  selectedIds: string[]
  data: any[]
  onClearSelection: () => void
  onBulkDelete?: (ids: string[]) => Promise<void>
  onBulkUpdate?: (ids: string[], updates: any) => Promise<void>
  entityType: string
}

export function BulkActionsToolbar({
  selectedIds,
  data,
  onClearSelection,
  onBulkDelete,
  onBulkUpdate,
  entityType,
}: BulkActionsToolbarProps) {
  const [loading, setLoading] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  async function handleExport() {
    setLoading(true)
    try {
      const selectedData = data.filter((item) => selectedIds.includes(item.id))
      const csv = await exportToCSV(selectedData, `${entityType}-export.csv`)

      const blob = new Blob([csv], { type: "text/csv" })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${entityType}-${new Date().toISOString().split("T")[0]}.csv`
      a.click()
      window.URL.revokeObjectURL(url)

      toast.success(`Exported ${selectedIds.length} ${entityType}(s)`)
    } catch (error) {
      console.error("Export error:", error)
      toast.error("Failed to export data")
    }
    setLoading(false)
  }

  async function handleBulkDelete() {
    if (!onBulkDelete) return
    setDeleteConfirmOpen(true)
  }

  async function onConfirmDelete() {
    if (!onBulkDelete) return
    try {
      await onBulkDelete(selectedIds)
      toast.success(`Deleted ${selectedIds.length} ${entityType}(s)`)
      onClearSelection()
    } catch (error) {
      console.error("Bulk delete error:", error)
      toast.error("Failed to delete items")
    }
    setLoading(false)
  }

  if (selectedIds.length === 0) return null

  return (
    <div className="flex items-center gap-2 p-4 bg-muted/50 border-b">
      <span className="text-sm font-medium">{selectedIds.length} selected</span>

      <Button variant="outline" size="sm" onClick={handleExport} disabled={loading}>
        <Download className="h-4 w-4 mr-2" />
        Export
      </Button>

      {onBulkDelete && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleBulkDelete}
          disabled={loading}
          className="text-destructive bg-transparent"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={loading}>
            <MoreHorizontal className="h-4 w-4 mr-2" />
            More Actions
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => toast.info("Bulk update coming soon")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Activate
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast.info("Bulk update coming soon")}>
            <XCircle className="h-4 w-4 mr-2" />
            Deactivate
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="ghost" size="sm" onClick={onClearSelection}>
        Clear Selection
      </Button>

      <DeleteConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        onConfirm={onConfirmDelete}
        title={`Delete ${selectedIds.length} ${entityType}(s)`}
        description={`Are you sure you want to delete ${selectedIds.length} ${entityType}(s)? This action cannot be undone.`}
      />
    </div>
  )
}
