"use client"

import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
} from "@/components/ui/menubar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { LogOut, User, Settings, LayoutDashboard } from "lucide-react"
import { logoutAction } from "@/app/(auth)/actions"
import type { UserSession } from "@/lib/types"
import type { Role, Permission } from "@/lib/permissions"
import { hasAnyPermission, hasPermission } from "@/lib/permissions"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { CommandPalette } from "@/components/command-palette"
import { useModule, type ModuleType } from "@/app/providers/module-provider"
import {
  dataNavItems,
  salesNavItems,
  purchasingNavItems,
  adminNavItems,
} from "@/lib/navigation"

const modulePermissions: Record<ModuleType, Permission[]> = {
  data: ["manage_customers", "manage_suppliers", "manage_products", "manage_inventory"],
  sales: ["manage_quotes", "manage_invoices", "manage_payments"],
  purchase: ["manage_orders", "manage_invoices", "manage_payments"],
  settings: ["manage_payments", "manage_users", "manage_settings", "view_reports"],
}

interface TabConfig {
  module: ModuleType
  label: string
}

const allTabs: TabConfig[] = [
  { module: "data", label: "Data" },
  { module: "sales", label: "Sells" },
  { module: "purchase", label: "Purchases" },
  { module: "settings", label: "Settings" },
]

interface DashboardMenubarProps {
  user: UserSession
}

export function DashboardMenubar({ user }: DashboardMenubarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const userRole = user.role as Role
  const { currentModule, setModule } = useModule()

  const visibleTabs = allTabs.filter(tab =>
    hasAnyPermission(userRole, modulePermissions[tab.module])
  )

  function getNavItems(module: ModuleType) {
    const items = {
      data: dataNavItems,
      sales: salesNavItems,
      purchase: purchasingNavItems,
      settings: adminNavItems,
    }[module]

    return items.filter(
      item => !item.requiredPermission || hasPermission(userRole, item.requiredPermission)
    )
  }

  async function handleLogout() {
    await logoutAction()
    router.push("/login")
    router.refresh()
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/")

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 bg-background/40 backdrop-blur-2xl px-4 md:px-6 border-b border-border/20">
      <Link href="/dashboard" className="flex items-center gap-3 shrink-0">
        <div className="flex items-center justify-center size-9 bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/30">
          <LayoutDashboard className="size-5" />
        </div>
        <div className="flex flex-col leading-tight max-md:hidden">
          <span className="font-black text-base tracking-tight text-foreground">RealCRM</span>
          <span className="text-[9px] text-muted-foreground uppercase tracking-[0.2em] font-extrabold">Commercial OS</span>
        </div>
      </Link>

      <Menubar className="border-none bg-transparent shadow-none gap-0 h-10">
        {visibleTabs.map((tab) => {
          const navItems = getNavItems(tab.module)
          if (navItems.length === 0) return null

          return (
            <MenubarMenu key={tab.module}>
              <MenubarTrigger
                className={`h-10 px-5 text-xs font-black uppercase tracking-widest cursor-pointer rounded-none data-[state=open]:bg-accent data-[state=open]:text-accent-foreground ${
                  currentModule === tab.module
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </MenubarTrigger>
              <MenubarContent className="min-w-[220px] p-2" align="start">
                {navItems.map((item) => (
                  <MenubarItem
                    key={item.href}
                    onClick={() => {
                      setModule(tab.module)
                      router.push(item.href)
                    }}
                    className={`h-11 px-4 cursor-pointer ${
                      isActive(item.href)
                        ? "bg-primary/10 text-primary font-bold"
                        : ""
                    }`}
                  >
                    <item.icon className="size-4 mr-3 shrink-0" />
                    <span>{item.title}</span>
                  </MenubarItem>
                ))}
              </MenubarContent>
            </MenubarMenu>
          )
        })}
      </Menubar>

      <div className="flex items-center gap-3 ml-auto">
        <NotificationBell />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-auto p-1.5 hover:bg-accent flex items-center gap-3">
              <div className="relative">
                <div className="flex size-9 items-center justify-center bg-primary/10 text-primary overflow-hidden font-black border border-primary/20">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-green-500" />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mt-2 rounded-xl p-2 border-border/20 shadow-xl">
            <DropdownMenuLabel className="px-3 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
              My Workspace
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="h-10 px-3 cursor-pointer">
              <User className="mr-3 size-4" />
              <span className="font-semibold text-sm">View Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="h-10 px-3 cursor-pointer">
              <a href="/dashboard/settings" className="flex items-center">
                <Settings className="mr-3 size-4" />
                <span className="font-semibold text-sm">System Settings</span>
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="h-10 px-3 cursor-pointer text-destructive focus:text-destructive"
            >
              <LogOut className="mr-3 size-4" />
              <span className="font-black text-xs uppercase tracking-widest">Disconnect</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandPalette />
    </header>
  )
}
