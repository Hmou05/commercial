"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Download, UploadCloud, FileType, AlertCircle } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export function ImportExportClient() {
  const [exportType, setExportType] = useState("customers")
  const [importType, setImportType] = useState("products")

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
                            <SelectItem value="customers">Customers Directory</SelectItem>
                            <SelectItem value="suppliers">Suppliers Directory</SelectItem>
                            <SelectItem value="products">Product Catalog & Stock</SelectItem>
                            <SelectItem value="sales_invoices">Sales Invoices</SelectItem>
                        </SelectContent>
                    </Select>
               </div>
               <Button className="bg-slate-900"><Download className="mr-2 h-4 w-4" /> Generate CSV</Button>
            </div>
            
            <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Export Notice</AlertTitle>
                <AlertDescription>
                   Depending on the size of your database, generating the CSV for Invoices or Stock Movements may take up to a minute. Wait for the download prompt to appear.
                </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="import">
        <Card>
          <CardHeader>
            <CardTitle>Bulk Import Data</CardTitle>
            <CardDescription>Upload a CSV file to mass-create records. Ensure your headers match the required format.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
               <div className="w-72">
                    <Select value={importType} onValueChange={setImportType}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="customers">Import Customers</SelectItem>
                            <SelectItem value="suppliers">Import Suppliers</SelectItem>
                            <SelectItem value="products">Import Products</SelectItem>
                        </SelectContent>
                    </Select>
               </div>
               <Button variant="outline"><FileType className="mr-2 h-4 w-4" /> Download Template CSV</Button>
            </div>

            <div className="border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer group">
                <div className="bg-primary/10 p-4 rounded-full text-primary mb-4 group-hover:scale-110 transition-transform">
                    <UploadCloud className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg">Click or drag CSV file to upload</h3>
                <p className="text-sm text-muted-foreground mt-1">Maximum file size: 10MB</p>
                <input type="file" accept=".csv" className="hidden" />
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
