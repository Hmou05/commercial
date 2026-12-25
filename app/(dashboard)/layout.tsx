import type React from "react"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardHeader } from "@/components/layout/dashboard-header"
import { FocusBar } from "@/components/focus/focus-bar"
import { KeyboardShortcutsProvider } from "@/components/keyboard-shortcuts-provider"
import { ModuleProvider } from "@/app/providers/module-provider"
import { SettingsProvider } from "@/app/providers/settings-context"


export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  return (
    <SettingsProvider>
      <ModuleProvider>
        <div className="flex min-h-screen flex-col">
          <DashboardHeader user={session} />
          <FocusBar />
          <KeyboardShortcutsProvider />
          <main className="flex-1 overflow-x-hidden">
            <div className="container-wide py-6">
              {children}
            </div>
          </main>
        </div>
      </ModuleProvider>
    </SettingsProvider>
  )
}
