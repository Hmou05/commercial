"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Download } from "lucide-react"
import { exportToCSV, exportToJSON, formatDataForExport } from "@/lib/export-utils"

interface ExportButtonProps {
  data: Record<string, any>[]
  filename: string
  columns?: string[]
  dateFields?: string[]
}

export function ExportButton({ data, filename, columns, dateFields = [] }: ExportButtonProps) {
  if (data.length === 0) {
    return null
  }

  const formattedData = formatDataForExport(data, dateFields)

  const handleExportCSV = () => {
    exportToCSV({
      data: formattedData,
      filename,
      format: "csv",
      columns,
    })
  }

  const handleExportJSON = () => {
    exportToJSON({
      data: formattedData,
      filename,
      format: "json",
      columns,
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 bg-transparent">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Export As</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleExportCSV}>CSV</DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportJSON}>JSON</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
