"use client"

import { useState } from "react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Download, FileJson, File } from "lucide-react"
import { exportInvoicePDF, downloadPDF } from "@/lib/export-pdf"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"

interface ExportDocumentButtonProps {
  document: any
  documentType: "INVOICE" | "QUOTE" | "DELIVERY_NOTE"
  fileName: string
}

export function ExportDocumentButton({ document, documentType, fileName }: ExportDocumentButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [showErrorDialog, setShowErrorDialog] = useState(false)

  async function handleExportPDF() {
    setIsLoading(true)
    try {
      const blob = await exportInvoicePDF(document)
      await downloadPDF(blob, `${fileName}.pdf`)
    } catch (error) {
      console.error("Error exporting PDF:", error)
      setShowErrorDialog(true)
    } finally {
      setIsLoading(false)
    }
  }

  function handleExportJSON() {
    const dataStr = JSON.stringify(document, null, 2)
    const blob = new Blob([dataStr], { type: "application/json" })
    downloadPDF(blob, `${fileName}.json`)
  }

  function handleExportCSV() {
    const products = document.products || []
    const headers = ["Product", "Quantity", "Unit Price", "Net Amount", "Tax Amount", "Total"]
    const rows = products.map((p: any) => [p.product_name, p.qte, p.price, p.net_amount, p.tax_amount, p.total_amount])

    const csv = [headers.join(","), ...rows.map((row: any[]) => row.join(","))].join("\n")

    const blob = new Blob([csv], { type: "text/csv" })
    downloadPDF(blob, `${fileName}.csv`)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={isLoading}>
            <Download className="mr-2 h-4 w-4" />
            {isLoading ? "Exporting..." : "Export"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleExportPDF}>
            <File className="mr-2 h-4 w-4" />
            Export as PDF
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportJSON}>
            <FileJson className="mr-2 h-4 w-4" />
            Export as JSON
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportCSV}>
            <FileJson className="mr-2 h-4 w-4" />
            Export as CSV
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Export Failed</AlertDialogTitle>
            <AlertDialogDescription>
              Failed to export the PDF document. Please try again or check the console for more details.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowErrorDialog(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
