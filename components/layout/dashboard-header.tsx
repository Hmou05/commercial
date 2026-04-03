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
import { useModule } from "@/app/providers/module-provider"
import { useHeader } from "@/app/providers/header-context"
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

  const { currentModule, setModule } = useModule()
  const { title, description } = useHeader()

  return (
    <header className="sticky top-0 z-10 flex h-24 items-center justify-between gap-8 bg-background/40 backdrop-blur-2xl px-12 border-b border-border/20">
      <div className="flex items-center gap-6">
        <SidebarTrigger className="h-11 w-11 rounded-2xl hover:bg-primary/10 hover:text-primary transition-all border-none bg-white/50 shadow-sm" />

        {title && (
          <div className="flex flex-col">
            <h2 className="text-xl font-black text-gray-900 leading-tight">{title}</h2>
            {description && (
              <p className="text-xs font-bold text-muted-foreground leading-tight mt-0.5">{description}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center p-1.5 bg-white/60 rounded-2xl border border-border/30 shadow-sm">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setModule('data')
            router.push('/dashboard/products')
          }}
          className={`h-9 px-6 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentModule === 'data'
            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
            : 'text-muted-foreground hover:text-foreground hover:bg-white/50'
            }`}
        >
          Data
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setModule('sales')
            router.push('/dashboard/sales/delivery-notes')
          }}
          className={`h-9 px-6 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentModule === 'sales'
            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
            : 'text-muted-foreground hover:text-foreground hover:bg-white/50'
            }`}
        >
          Sells
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setModule('purchase')
            router.push('/dashboard/purchase/delivery-notes')
          }}
          className={`h-9 px-6 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentModule === 'purchase'
            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
            : 'text-muted-foreground hover:text-foreground hover:bg-white/50'
            }`}
        >
          Purchases
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setModule('settings')
            router.push('/dashboard/settings')
          }}
          className={`h-9 px-6 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentModule === 'settings'
            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
            : 'text-muted-foreground hover:text-foreground hover:bg-white/50'
            }`}
        >
          Settings
        </Button>
      </div>

      <div className="flex items-center gap-8">
        <div className="flex items-center gap-6">
          <NotificationBell />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-auto p-1.5 hover:bg-white/60 rounded-2xl flex items-center gap-4 group transition-all border border-transparent hover:border-border/30">
                <div className="relative">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary overflow-hidden font-black border border-primary/20 shadow-inner">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-green-500 shadow-sm" />
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 mt-3 rounded-3xl p-3 border-border/20 shadow-2xl glass-dark text-white animate-in-fade">
              <DropdownMenuLabel className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/50">My Workspace</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-white/10 mx-2" />
              <DropdownMenuItem className="rounded-2xl h-12 px-4 focus:bg-white/10 focus:text-white transition-all cursor-pointer group">
                <User className="mr-3 h-4.5 w-4.5 text-white/40 group-focus:text-white transition-colors" />
                <span className="font-bold text-sm text-white/90">View Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-2xl h-12 px-4 focus:bg-white/10 focus:text-white transition-all cursor-pointer group">
                <a href="/dashboard/settings" className="flex items-center">
                  <Settings className="mr-3 h-4.5 w-4.5 text-white/40 group-focus:text-white transition-colors" />
                  <span className="font-bold text-sm text-white/90">System Settings</span>
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-white/10 mx-2" />
              <DropdownMenuItem onClick={handleLogout} className="rounded-2xl h-12 px-4 focus:bg-destructive/10 focus:text-destructive transition-all cursor-pointer group text-destructive">
                <LogOut className="mr-3 h-4.5 w-4.5" />
                <span className="font-black text-sm uppercase tracking-widest">Disconnect</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CommandPalette />
    </header>
  )
}
