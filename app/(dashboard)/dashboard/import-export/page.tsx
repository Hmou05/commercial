import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { ImportExportClient } from "./import-export-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function ImportExportPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Import & Export Data" description="Import data from CSV files or export your data" />

      <Suspense fallback={<div>Loading...</div>}>
        <ImportExportClient userId={session.id} />
      </Suspense>
    </div>
  )
}
