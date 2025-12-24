import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { ShortcutsClient } from "./shortcuts-client"

export default async function KeyboardShortcutsPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Keyboard Shortcuts</h1>
        <p className="text-muted-foreground">Configure and view keyboard shortcuts for quick navigation</p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <ShortcutsClient />
      </Suspense>
    </div>
  )
}
