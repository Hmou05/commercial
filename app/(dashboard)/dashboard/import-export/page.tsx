import PageHeader from "@/components/layout/PageHeader"
import { ImportExportClient } from "./import-export-client"

export default function ImportExportPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Import & Export" description="Easily import and export your data in various formats." />
      <ImportExportClient />
    </div>
  )
}
