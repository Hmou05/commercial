"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Download, UploadCloud, FileType, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { toast } from "sonner"
import { getImportTemplate, importData } from "./actions"

const EXPORT_TYPES = [
  { value: "customers", label: "Répertoire Clients" },
  { value: "suppliers", label: "Répertoire Fournisseurs" },
  { value: "products", label: "Catalogue Produits" },
  { value: "sales_invoices", label: "Factures de Ventes" },
  { value: "stock", label: "État du Stock" },
] as const

const IMPORT_TYPES = [
  { value: "customers", label: "Clients" },
  { value: "suppliers", label: "Fournisseurs" },
  { value: "products", label: "Produits" },
] as const

function saveBlob(content: BlobPart, filename: string, mime = "text/csv;charset=utf-8") {
  try {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  } catch {
    toast.error("Le téléchargement a échoué dans ce navigateur.")
  }
}

interface ImportSummary {
  created: number
  failed: number
  errors: string[]
}

export function ImportExportClient() {
  const router = useRouter()
  const [exportType, setExportType] = useState("customers")
  const [importType, setImportType] = useState("customers")
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleExport = async () => {
    setExporting(true)
    try {
      const res = await fetch(`/api/export/${exportType}`)
      if (!res.ok) {
        toast.error("L'export a échoué.")
        return
      }
      const text = await res.text()
      saveBlob(text, `${exportType}-${new Date().toISOString().split("T")[0]}.csv`)
      toast.success("Export prêt, téléchargement démarré.")
    } catch {
      toast.error("L'export a échoué.")
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadTemplate = async () => {
    const result = await getImportTemplate(importType)
    if (result.success && result.csv) {
      saveBlob(result.csv, `template-${importType}.csv`)
    } else {
      toast.error(result.error || "Gabarit indisponible.")
    }
  }

  const handleFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Fichier trop volumineux (max 10 Mo).")
      return
    }
    setImporting(true)
    setSummary(null)
    try {
      const csvText = await file.text()
      const result = await importData(importType, csvText)
      if (result.success) {
        setSummary({ created: result.created ?? 0, failed: result.failed ?? 0, errors: result.errors ?? [] })
        toast.success(`${result.created} ligne(s) importée(s).`)
        router.refresh()
      } else {
        setSummary({ created: result.created ?? 0, failed: result.failed ?? 1, errors: result.errors ?? [result.error || "Échec"] })
        toast.error(result.error || result.errors?.[0] || "Échec de l'import.")
      }
    } catch (e) {
      toast.error("Lecture du fichier impossible.")
    } finally {
      setImporting(false)
    }
  }

  return (
    <Tabs defaultValue="export" className="space-y-6">
      <TabsList>
        <TabsTrigger value="export" className="px-8">Export Data</TabsTrigger>
        <TabsTrigger value="import" className="px-8">Import CSV</TabsTrigger>
      </TabsList>

      <TabsContent value="export">
        <Card>
          <CardHeader>
            <CardTitle>Download System Data</CardTitle>
            <CardDescription>Generate a CSV backup of your current database tables.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
               <div className="w-72">
                    <Select value={exportType} onValueChange={setExportType}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            {EXPORT_TYPES.map((t) => (
                              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
               </div>
               <Button onClick={handleExport} disabled={exporting}>
                 {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                 {exporting ? "Génération…" : "Generate CSV"}
               </Button>
            </div>

            <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Export Notice</AlertTitle>
                <AlertDescription>
                   Depending on the size of your database, generating the CSV for Invoices or Stock may take up to a minute. The download starts automatically.
                </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="import">
        <Card>
          <CardHeader>
            <CardTitle>Bulk Import Data</CardTitle>
            <CardDescription>Upload a CSV file to mass-create records. Ensure your headers match the required format: name, plus (clients/fournisseurs) type, phone, email, address, ice — or (produits) buy_price_ht, sell_price, stock_alert, tax_name.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
               <div className="w-72">
                    <Select value={importType} onValueChange={setImportType}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            {IMPORT_TYPES.map((t) => (
                              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
               </div>
               <Button variant="outline" onClick={handleDownloadTemplate}>
                 <FileType className="mr-2 h-4 w-4" /> Download Template CSV
               </Button>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const file = e.dataTransfer.files?.[0]
                if (file && importing === false) void handleFile(file)
              }}
              disabled={importing}
              className="w-full border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer group"
            >
                <div className="bg-primary/10 p-4 rounded-full text-primary mb-4 group-hover:scale-110 transition-transform">
                    <UploadCloud className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg">{importing ? "Import en cours…" : "Click or drag CSV file to upload"}</h3>
                <p className="text-sm text-muted-foreground mt-1">Maximum file size: 10MB</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleFile(file)
                    e.currentTarget.value = ""
                  }}
                />
            </button>

            {summary && (
              <Alert variant={summary.created > 0 ? "default" : "destructive"}>
                {summary.created > 0 ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <AlertTitle>
                  {summary.created} ligne(s) importée(s), {summary.failed} rejetée(s)
                </AlertTitle>
                <AlertDescription>
                  {summary.errors.slice(0, 5).map((e, i) => (
                    <div key={i} className="text-xs">{e}</div>
                  ))}
                  {summary.errors.length > 5 && (
                    <div className="text-xs">…et {summary.errors.length - 5} autre(s)</div>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
