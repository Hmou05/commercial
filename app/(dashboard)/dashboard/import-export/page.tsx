import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { ImportExportClient } from "./import-export-client"

export default async function ImportExportPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Import & Export Data</h1>
        <p className="text-muted-foreground">Import data from CSV files or export your data</p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <ImportExportClient userId={session.id} />
      </Suspense>
    </div>
  )
}
