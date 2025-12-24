"use client"

import { useRouter } from "next/navigation"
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
import { LogOut, User, Settings, Lock, Bell, CreditCard, BarChart3, Zap, Keyboard, BookPlus } from "lucide-react"
import { logoutAction } from "@/app/(auth)/actions"
import type { UserSession } from "@/lib/types"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { CommandPalette } from "@/components/command-palette"
import { QuickCreateMenu } from "@/components/quick-create-menu"

interface DashboardHeaderProps {
  user: UserSession
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const router = useRouter()

  async function handleLogout() {
    await logoutAction()
    router.push("/login")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-6">
      <SidebarTrigger className="-ml-2" />

      <div className="flex-1" />

      <QuickCreateMenu />

      <NotificationBell />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <Settings className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Settings</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/system" className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              System Settings
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/security" className="cursor-pointer">
              <Lock className="mr-2 h-4 w-4" />
              Security
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/notifications" className="cursor-pointer">
              <Bell className="mr-2 h-4 w-4" />
              Notifications
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/shortcuts" className="cursor-pointer">
              <Keyboard className="mr-2 h-4 w-4" />
              Keyboard Shortcuts
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/payment-methods" className="cursor-pointer">
              <CreditCard className="mr-2 h-4 w-4" />
              Payment Methods
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/categories" className="cursor-pointer">
              <BookPlus className="mr-2 h-4 w-4" />
              Categories
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/tax" className="cursor-pointer">
              <BarChart3 className="mr-2 h-4 w-4" />
              Tax Configuration
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/dashboard/settings/performance" className="cursor-pointer">
              <Zap className="mr-2 h-4 w-4" />
              Performance
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-medium">
              {user.name.charAt(0).toUpperCase()}
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col">
              <span>{user.name}</span>
              <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
              <span className="text-xs font-normal text-muted-foreground capitalize">{user.role}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <User className="mr-2 h-4 w-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} className="text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CommandPalette />
    </header>
  )
}
