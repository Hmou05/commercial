"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Upload, Download, FileText, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { parseCSV, importProducts, importCustomers, importSuppliers } from "@/lib/import-service"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ImportExportClientProps {
  userId: number
}

export function ImportExportClient({ userId }: ImportExportClientProps) {
  const [importType, setImportType] = useState<string>("PRODUCTS")
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  async function handleImport() {
    if (!file) {
      toast.error("Please select a file")
      return
    }

    setLoading(true)
    setImportResult(null)

    try {
      const content = await file.text()
      const data = await parseCSV(content)

      let result
      switch (importType) {
        case "PRODUCTS":
          result = await importProducts(data, userId)
          break
        case "CUSTOMERS":
          result = await importCustomers(data, userId)
          break
        case "SUPPLIERS":
          result = await importSuppliers(data, userId)
          break
        default:
          throw new Error("Invalid import type")
      }

      setImportResult(result)

      if (result.failed === 0) {
        toast.success(`Successfully imported ${result.imported} records`)
      } else {
        toast.warning(`Imported ${result.imported} records, ${result.failed} failed`)
      }
    } catch (error) {
      console.error("Import error:", error)
      toast.error("Failed to import data")
    }

    setLoading(false)
  }

  async function handleExport(type: string) {
    setLoading(true)

    try {
      const response = await fetch(`/api/export/${type.toLowerCase()}`)
      const blob = await response.blob()

      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${type.toLowerCase()}-${new Date().toISOString().split("T")[0]}.csv`
      a.click()
      window.URL.revokeObjectURL(url)

      toast.success(`Exported ${type.toLowerCase()} successfully`)
    } catch (error) {
      console.error("Export error:", error)
      toast.error("Failed to export data")
    }

    setLoading(false)
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="p-6">
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Import Data
            </h2>
            <p className="text-sm text-muted-foreground">Import data from CSV files</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Import Type</Label>
              <Select value={importType} onValueChange={setImportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRODUCTS">Products</SelectItem>
                  <SelectItem value="CUSTOMERS">Customers</SelectItem>
                  <SelectItem value="SUPPLIERS">Suppliers</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Select CSV File</Label>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                CSV file should have headers matching database columns. Download a template for the correct format.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button onClick={handleImport} disabled={loading || !file} className="flex-1">
                <Upload className="h-4 w-4 mr-2" />
                {loading ? "Importing..." : "Import"}
              </Button>
              <Button variant="outline" onClick={() => toast.info("Template download coming soon")}>
                <FileText className="h-4 w-4 mr-2" />
                Template
              </Button>
            </div>

            {importResult && (
              <Alert className={importResult.failed > 0 ? "border-orange-500" : "border-green-500"}>
                <AlertDescription>
                  <div className="space-y-1">
                    <p className="font-medium">Import Complete</p>
                    <p className="text-sm">Successfully imported: {importResult.imported}</p>
                    {importResult.failed > 0 && (
                      <p className="text-sm text-orange-600">Failed: {importResult.failed}</p>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Data
            </h2>
            <p className="text-sm text-muted-foreground">Export your data to CSV files</p>
          </div>

          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full justify-start bg-transparent"
              onClick={() => handleExport("PRODUCTS")}
              disabled={loading}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Products
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start bg-transparent"
              onClick={() => handleExport("CUSTOMERS")}
              disabled={loading}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Customers
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start bg-transparent"
              onClick={() => handleExport("SUPPLIERS")}
              disabled={loading}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Suppliers
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start bg-transparent"
              onClick={() => handleExport("INVOICES")}
              disabled={loading}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Invoices
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start bg-transparent"
              onClick={() => handleExport("STOCK")}
              disabled={loading}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Stock Levels
            </Button>
          </div>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Exported files are in CSV format and can be opened in Excel or any spreadsheet application.
            </AlertDescription>
          </Alert>
        </div>
      </Card>
    </div>
  )
}
