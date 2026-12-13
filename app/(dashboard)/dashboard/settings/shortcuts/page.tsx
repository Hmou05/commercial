import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { ShortcutsClient } from "./shortcuts-client"
import PageHeader from "@/components/layout/PageHeader"


export default async function KeyboardShortcutsPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Raccourcis clavier" description="Raccourcis pour une navigation rapide" />

      <Suspense fallback={<div>Loading...</div>}>
        <ShortcutsClient />
      </Suspense>
    </div>
  )
}
