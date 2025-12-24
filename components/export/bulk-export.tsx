"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Download } from "lucide-react"
import { exportToCSV, exportToJSON } from "@/lib/export-utils"

interface BulkExportProps {
  title: string
  description: string
  exportOptions: Array<{
    label: string
    value: string
    endpoint: string
  }>
  defaultFormat?: "csv" | "json"
}

export function BulkExport({ title, description, exportOptions, defaultFormat = "csv" }: BulkExportProps) {
  const [open, setOpen] = useState(false)
  const [format, setFormat] = useState<"csv" | "json">(defaultFormat)
  const [selectedOptions, setSelectedOptions] = useState<string[]>([exportOptions[0]?.value || ""])
  const [loading, setLoading] = useState(false)

  const handleExport = async () => {
    if (selectedOptions.length === 0) return

    setLoading(true)
    try {
      const allData: Record<string, any>[] = []

      for (const option of selectedOptions) {
        const endpoint = exportOptions.find((o) => o.value === option)?.endpoint
        if (!endpoint) continue

        const response = await fetch(endpoint)
        const data = await response.json()
        if (Array.isArray(data)) {
          allData.push(...data)
        }
      }

      const filename = `export-${new Date().toISOString().split("T")[0]}`

      if (format === "csv") {
        exportToCSV({
          data: allData,
          filename,
          format: "csv",
        })
      } else {
        exportToJSON({
          data: allData,
          filename,
          format: "json",
        })
      }

      setOpen(false)
    } catch (error) {
      console.error("Export failed:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 bg-transparent">
          <Download className="h-4 w-4" />
          Bulk Export
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Format</label>
            <Select value={format} onValueChange={(value: any) => setFormat(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Select Data to Export</label>
            <div className="space-y-2">
              {exportOptions.map((option) => (
                <div key={option.value} className="flex items-center gap-2">
                  <Checkbox
                    id={option.value}
                    checked={selectedOptions.includes(option.value)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedOptions([...selectedOptions, option.value])
                      } else {
                        setSelectedOptions(selectedOptions.filter((v) => v !== option.value))
                      }
                    }}
                  />
                  <label htmlFor={option.value} className="text-sm cursor-pointer">
                    {option.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleExport} disabled={loading || selectedOptions.length === 0}>
              {loading ? "Exporting..." : "Export"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
