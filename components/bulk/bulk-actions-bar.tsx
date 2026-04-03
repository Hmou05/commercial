"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Trash2, Download } from "lucide-react"
import { exportToCSV } from "@/lib/bulk-operations"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

export function BulkActionsBar({
  selectedIds,
  onSelectAll,
  onClearSelection,
  onDelete,
  onStatusChange,
  allIds,
  data,
}: {
  selectedIds: string[]
  onSelectAll: (selected: boolean) => void
  onClearSelection: () => void
  onDelete: (ids: string[]) => Promise<void>
  onStatusChange?: (ids: string[], status: string) => Promise<void>
  allIds: string[]
  data: any[]
}) {
  const [loading, setLoading] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  if (selectedIds.length === 0) return null

  const handleDelete = () => {
    setDeleteConfirmOpen(true)
  }

  const onConfirmDelete = async () => {
    setLoading(true)
    try {
      await onDelete(selectedIds)
      onClearSelection()
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    const selectedData = data.filter((item) => selectedIds.includes(item.id))
    exportToCSV(selectedData, `export`)
  }

  return (
    <div className="flex items-center gap-2 p-4 bg-accent rounded-lg">
      <Checkbox
        checked={selectedIds.length === allIds.length}
        onCheckedChange={(checked) => onSelectAll(checked as boolean)}
      />
      <span className="text-sm font-medium">{selectedIds.length} selected</span>

      <div className="flex-1" />

      <Button size="sm" variant="outline" onClick={handleExport}>
        <Download className="h-4 w-4 mr-2" />
        Export
      </Button>

      {onStatusChange && (
        <Select onValueChange={(status) => onStatusChange(selectedIds, status)}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Change status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
          </SelectContent>
        </Select>
      )}

      <Button size="sm" variant="destructive" onClick={handleDelete} disabled={loading}>
        <Trash2 className="h-4 w-4 mr-2" />
        Delete
      </Button>

      <Button size="sm" variant="ghost" onClick={onClearSelection}>
        Clear
      </Button>

      <DeleteConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        onConfirm={onConfirmDelete}
        title={`Delete ${selectedIds.length} items`}
        description={`Are you sure you want to delete ${selectedIds.length} items? This action cannot be undone.`}
      />
    </div>
  )
}
