import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"
import { ImportExportClient } from "./import-export-client"

export default function ImportExportPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Data Import & Export" description="Migrate your catalog, contacts, and transactions via CSV." />
      <ImportExportClient />
    </div>
  )
}
