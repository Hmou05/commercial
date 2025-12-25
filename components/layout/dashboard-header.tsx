"use client"

import { useRouter, usePathname } from "next/navigation"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogOut, User, Settings, Search } from "lucide-react"
import { logoutAction } from "@/app/(auth)/actions"
import type { UserSession } from "@/lib/types"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { CommandPalette } from "@/components/command-palette"
import Link from "next/link"
import { salesNavItems, purchasingNavItems, inventoryNavItems } from "@/lib/navigation"

interface DashboardHeaderProps {
  user: UserSession
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const router = useRouter()
  const pathname = usePathname()

  async function handleLogout() {
    await logoutAction()
    router.push("/login")
    router.refresh()
  }

  const getSubNavItems = () => {
    if (pathname.startsWith("/dashboard/sales")) return salesNavItems
    if (pathname.startsWith("/dashboard/purchase")) return purchasingNavItems
    if (pathname.startsWith("/dashboard/inventory")) return inventoryNavItems
    return []
  }

  const subNavItems = getSubNavItems()

  return (
    <header className="sticky top-0 z-10 flex h-20 items-center justify-between gap-4 bg-background/80 backdrop-blur-md px-8 border-b border-border/40">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all border-none" />
      </div>

      {subNavItems.length > 0 && (
        <nav className="hidden lg:flex items-center gap-1 bg-muted/40 p-1 rounded-2xl border border-border/50 animate-in-slide-up">
          {subNavItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Button
                key={item.href}
                variant="ghost"
                asChild
                className={`h-9 px-4 rounded-xl text-xs font-black transition-all ${isActive
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                  }`}
              >
                <Link href={item.href} className="flex items-center gap-2">
                  <item.icon className={`h-3.5 w-3.5 ${isActive ? "text-primary" : "text-muted-foreground/50"}`} />
                  {item.title}
                </Link>
              </Button>
            )
          })}
        </nav>
      )}

      <div className="flex items-center gap-4">
        <NotificationBell />

        <div className="flex items-center gap-3 pl-4 border-l">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-auto p-1 pr-3 hover:bg-muted/50 rounded-xl flex items-center gap-3 group transition-all">
                <div className="relative">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary overflow-hidden font-black border border-primary/20">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-green-500 shadow-sm" />
                </div>
                <div className="hidden md:flex flex-col items-start text-left pr-2">
                  <span className="text-sm font-black text-foreground leading-none">{user.name}</span>
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-bold">En ligne</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 mt-2 rounded-xl p-2 border-none shadow-2xl glass animate-in-fade">
              <DropdownMenuLabel className="px-3 py-2 text-xs font-black uppercase tracking-widest text-muted-foreground">Mon Compte</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border/50 mx-2" />
              <DropdownMenuItem className="rounded-xl h-11 px-3 focus:bg-primary/10 focus:text-primary transition-colors cursor-pointer group">
                <User className="mr-3 h-4 w-4 text-muted-foreground group-focus:text-primary transition-colors" />
                <span className="font-bold text-sm">Profil</span>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-xl h-11 px-3 focus:bg-primary/10 focus:text-primary transition-colors cursor-pointer group">
                <a href="/dashboard/settings" className="flex items-center">
                  <Settings className="mr-3 h-4 w-4 text-muted-foreground group-focus:text-primary transition-colors" />
                  <span className="font-bold text-sm">Paramètres</span>
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border/50 mx-2" />
              <DropdownMenuItem onClick={handleLogout} className="rounded-xl h-11 px-3 focus:bg-destructive/10 focus:text-destructive transition-colors cursor-pointer group text-destructive">
                <LogOut className="mr-3 h-4 w-4" />
                <span className="font-bold text-sm">Déconnexion</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CommandPalette />
    </header>
  )
}
