import type React from "react"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardMenubar } from "@/components/layout/dashboard-menubar"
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
          <DashboardMenubar user={session} />
          <main className="flex-1 overflow-x-hidden min-h-svh bg-background">
            <div className="container-wide py-8">
              {children}
            </div>
          </main>
          <KeyboardShortcutsProvider />
        </ModuleProvider>
    </SettingsProvider>
  )
}
