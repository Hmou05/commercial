import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { ShortcutsClient } from "./shortcuts-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function KeyboardShortcutsPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Keyboard Shortcuts" description="Configure and view keyboard shortcuts for quick navigation" />

      <Suspense fallback={<div>Loading...</div>}>
        <ShortcutsClient />
      </Suspense>
    </div>
  )
}
