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
import { LogOut, User, Settings, Search, LayoutDashboard, ChevronDown } from "lucide-react"
import { logoutAction } from "@/app/(auth)/actions"
import type { UserSession } from "@/lib/types"
import { NotificationBell } from "@/components/notifications/notification-bell"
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

  const tabs = tabsForModule(currentModule)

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
        {/* Module switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex h-8 items-center gap-2 rounded-md px-2 hover:bg-accent"
            aria-label="Changer de module"
          >
            {(() => {
              const Icon = moduleIcons[currentModule] ?? LayoutDashboard
              return <Icon className="h-4 w-4 text-primary" />
            })()}
            <span className="hidden text-sm font-semibold text-foreground sm:inline">
              {moduleLabels[currentModule] ?? "Données"}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44">
            <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Modules</DropdownMenuLabel>
            {MODULES.map((m) => (
              <DropdownMenuItem
                key={m}
                className={`cursor-pointer ${m === currentModule ? "bg-accent" : ""}`}
                onClick={() => {
                  setModule(m)
                  router.push(moduleLandings[m])
                }}
              >
                {(() => {
                  const Icon = moduleIcons[m] ?? LayoutDashboard
                  return <Icon className="mr-2 h-4 w-4" />
                })()}
                {moduleLabels[m]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Search trigger */}
        <button
          type="button"
          onClick={openCommandPalette}
          className="mr-2 hidden h-8 w-80 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:bg-accent md:flex xl:w-96"
        >
          <Search className="h-4 w-4" />
          Rechercher produits, clients, factures…
          <kbd className="ml-auto rounded-sm border border-border bg-muted px-1.5 text-[10px] text-muted-foreground">
            Ctrl K
          </kbd>
        </button>

        <div className="flex-1" />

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

      {/* Object tabs */}
      <nav className="flex h-10 items-stretch overflow-x-auto border-b border-border bg-background" aria-label="Navigation du module">
        {tabs.map((tab) => {
          // Longest-prefix wins so a parent (Stock) never lights up next to
          // its own child (Mouvements).
          const matches = tabs.filter(
            (t) => (pathname === t.href) || (pathname?.startsWith(t.href + "/") ?? false),
          )
          const longest = matches.reduce(
            (best, t) => (t.href.length > (best?.href.length ?? -1) ? t : best),
            undefined as (typeof tabs)[number] | undefined,
          )
          const active = longest?.href === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex shrink-0 items-center whitespace-nowrap border-b-2 px-4 text-sm transition-colors ${
                active
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {tab.title}
            </Link>
          )
        })}
      </nav>

      <CommandPalette />
    </header>
  )
}
