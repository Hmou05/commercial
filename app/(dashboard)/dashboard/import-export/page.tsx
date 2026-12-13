import PageHeader from "@/components/layout/PageHeader"
import { ImportExportClient } from "./import-export-client"

export default function ImportExportPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Import / Export" description="Importez et exportez vos données au format CSV." />
      <ImportExportClient />
    </div>
  )
}
