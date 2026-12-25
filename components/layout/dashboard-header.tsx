"use client"

import { usePathname, useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from "next/link"
import { ChevronDown, LogOut, User, Settings, Search, LayoutDashboard } from "lucide-react"
import { logoutAction } from "@/app/(auth)/actions"
import type { UserSession } from "@/lib/types"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { HeaderClock } from "@/components/layout/header-clock"
import { CommandPalette, openCommandPalette } from "@/components/command-palette"
import { ThemeToggleItem } from "@/components/theme-toggle"
import { useModule } from "@/app/providers/module-provider"
import { MODULES, moduleIcons, moduleLabels, moduleLandings, tabsForModule } from "@/lib/module-tabs"

interface DashboardHeaderProps {
  user: UserSession
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { currentModule, setModule } = useModule()

  async function handleLogout() {
    await logoutAction()
    router.push("/login")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-30">
      {/* Global bar */}
      <div className="flex h-12 items-center gap-2 border-b border-border bg-background px-3">
        <Link
          href="/dashboard"
          aria-label="Tableau de bord"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors ${
            pathname === "/dashboard"
              ? "bg-accent text-primary"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
        </Link>
        {/* Search trigger */}
        <button
          type="button"
          onClick={openCommandPalette}
          className="mr-2 hidden h-8 w-56 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:bg-accent md:flex xl:w-96"
        >
          <Search className="h-4 w-4" />
          Rechercher…
          <kbd className="ml-auto rounded-sm border border-border bg-muted px-1.5 text-[10px] text-muted-foreground">
            Ctrl K
          </kbd>
        </button>

        {/* Module groups. Every group opens its tab list as a dropdown menu
            on first click (landing page first); the current one is lit up.
            Switching happens through the menu items. */}
        <nav className="flex items-center gap-1" aria-label="Modules">
          {MODULES.map((m) => {
            const Icon = moduleIcons[m] ?? LayoutDashboard
            const active = m === currentModule
            // Longest-prefix wins so a parent (Stock) never lights up next to
            // its own child (Mouvements) inside the menu.
            const groupTabs = tabsForModule(m)
            const activeTab = groupTabs
              .filter((t) => pathname === t.href || (pathname?.startsWith(t.href + "/") ?? false))
              .reduce(
                (best, t) => (t.href.length > (best?.href.length ?? -1) ? t : best),
                undefined as (typeof groupTabs)[number] | undefined,
              )
            return (
              <DropdownMenu key={m}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm transition-colors outline-none data-[state=open]:bg-accent/80 sm:px-3 ${
                      active
                        ? "bg-accent font-semibold text-primary hover:bg-accent/80"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{moduleLabels[m]}</span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-64">
                  <DropdownMenuItem asChild className="cursor-pointer" onSelect={() => setModule(m)}>
                    <Link href={moduleLandings[m]}>
                      <Icon className="mr-2 h-4 w-4" />
                      Accueil {moduleLabels[m]}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {groupTabs.map((tab) => {
                    const TabIcon = tab.icon
                    const active = tab === activeTab
                    return (
                      <DropdownMenuItem
                        key={tab.href}
                        asChild
                        onSelect={() => setModule(m)}
                        className={`cursor-pointer ${active ? "font-semibold text-primary" : ""}`}
                      >
                        <Link href={tab.href}>
                          <TabIcon className="mr-2 h-4 w-4" />
                          {tab.title}
                        </Link>
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            )
          })}
        </nav>

        <div className="flex-1" />

        <HeaderClock />

        <NotificationBell />

        {/* User */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="relative ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary transition-colors hover:bg-primary/20"
              aria-label="Menu utilisateur"
            >
              {user.name.charAt(0).toUpperCase()}
              <span className="absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-green-500" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              Mon espace
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/dashboard/settings/users">
                <User className="mr-2 h-4 w-4" />
                Profil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/dashboard/settings">
                <Settings className="mr-2 h-4 w-4" />
                Paramètres
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <ThemeToggleItem />
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandPalette />
    </header>
  )
}
