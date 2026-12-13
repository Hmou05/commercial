"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  LayoutDashboard,
} from "lucide-react"
import type { UserSession } from "@/lib/types"
import {
  dataNavItems,
  salesNavItems,
  purchasingNavItems,
  adminNavItems,
} from "@/lib/navigation"
import { useModule } from "@/app/providers/module-provider"

interface DashboardSidebarProps {
  user: UserSession
}

const roleLabels: Record<string, string> = {
  ADMIN: "Administrateur",
  MANAGER: "Gestionnaire",
  SALES: "Commercial",
  WAREHOUSE: "Magasinier",
}

export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const pathname = usePathname()
  const { state } = useSidebar()
  const { currentModule } = useModule()

  const getNavItems = () => {
    switch (currentModule) {
      case 'data': return dataNavItems
      case 'sales': return salesNavItems
      case 'purchase': return purchasingNavItems
      case 'settings': return adminNavItems
      default: return dataNavItems
    }
  }

  const items = getNavItems()

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="flex flex-col items-center py-4 transition-none">
        <Link
          href="/dashboard"
          className={`flex items-center gap-3 ${state === "collapsed" ? "w-full justify-center" : ""}`}
        >
          <div className={`flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground ${state === "collapsed" ? "h-9 w-9" : "h-10 w-10"}`}>
            <LayoutDashboard className="h-5 w-5" />
          </div>
          {state !== "collapsed" && (
            <div className="flex flex-col whitespace-nowrap">
              <span className="text-base font-semibold tracking-tight text-foreground">RealCRM</span>
              <span className="mt-0.5 text-[11px] text-muted-foreground">Commercial OS</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className={state === "collapsed" ? "px-1" : "px-3"}>
        <div className="flex flex-col gap-6 py-4">
          <SidebarMenu className="gap-1">
            {items.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href);
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={state === "collapsed" ? item.title : undefined}
                    className="h-9 justify-start rounded-md border-l-2 border-transparent px-2 transition-colors data-[active=true]:border-l-primary data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold data-[active=true]:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  >
                    <Link href={item.href} className="flex items-center gap-2.5">
                      <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-sidebar-accent-foreground" : "text-muted-foreground"}`} />
                      <span className={`text-sm ${isActive ? "font-semibold" : "text-foreground/90"}`}>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </div>
      </SidebarContent>

      <SidebarFooter className="flex flex-col items-center border-t border-sidebar-border p-3">
        <div className={`flex items-center gap-3 ${state === "collapsed" ? "w-full justify-center" : ""}`}>
          <div className="relative">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/20">
              {user.name?.[0] || "U"}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-green-500" />
          </div>
          {state !== "collapsed" && (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold leading-tight text-foreground">{user.name}</span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                {roleLabels[user.role] ?? user.role}
              </span>
            </div>
          )}
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar >
  )
}
