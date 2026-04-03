import type React from "react"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar"
import { DashboardHeader } from "@/components/layout/dashboard-header"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { KeyboardShortcutsProvider } from "@/components/keyboard-shortcuts-provider"
import { ModuleProvider } from "@/app/providers/module-provider"
import { HeaderProvider } from "@/app/providers/header-context"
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
      <HeaderProvider>
        <ModuleProvider>
          <SidebarProvider>
            <DashboardSidebar user={session} />
            <SidebarInset className="bg-background">
              <DashboardHeader user={session} />
              <main className="flex-1 overflow-x-hidden">
                <div className="container-wide py-8">
                  {children}
                </div>
              </main>
            </SidebarInset>
            <KeyboardShortcutsProvider />
          </SidebarProvider>
        </ModuleProvider>
      </HeaderProvider>
    </SettingsProvider>
  )
}
