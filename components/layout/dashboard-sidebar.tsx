"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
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


export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const pathname = usePathname()
  const { state } = useSidebar()
  const { currentModule } = useModule()
  const isCollapsed = state === "collapsed"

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
    <Sidebar collapsible="icon" className="border-r border-border/40 bg-white/50 backdrop-blur-xl">
      <SidebarHeader className={`py-10 transition-all duration-300 flex flex-col items-center ${isCollapsed ? 'px-0' : 'px-8'}`}>
        <Link href="/dashboard" className={`flex items-center gap-4 transition-all duration-300 ${isCollapsed ? 'justify-center w-full' : ''}`}>
          <div className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-2xl shadow-primary/30 transition-all duration-300 ${isCollapsed ? 'h-10 w-10' : 'h-12 w-12'}`}>
            <LayoutDashboard className={`${isCollapsed ? 'h-5 w-5' : 'h-7 w-7'}`} />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col animate-in-fade fill-mode-forwards whitespace-nowrap">
              <span className="font-black text-xl tracking-tight text-foreground">RealCRM</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] mt-1 font-extrabold opacity-70">Commercial OS</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className={isCollapsed ? "px-1" : "px-4"}>
        <div className="flex flex-col gap-6 py-6">
          <SidebarMenu className="gap-1">
            {items.map((item, index) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href);
              return (
                <SidebarMenuItem key={item.href} style={{ animationDelay: `${index * 40}ms` }} className="animate-in-slide-up opacity-0 fill-mode-forwards">
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={isCollapsed ? item.title : undefined}
                    className={`h-11 rounded-2xl data-[active=true]:bg-primary data-[active=true]:text-primary-foreground data-[active=true]:shadow-lg data-[active=true]:shadow-primary/25 hover:bg-primary/5 transition-all duration-300 group ${isCollapsed ? 'px-0 justify-center' : 'px-4'}`}
                  >
                    <Link href={item.href} className={`flex items-center gap-4 ${isCollapsed ? 'justify-center' : ''}`}>
                      <item.icon className={`h-5 w-5 shrink-0 transition-all duration-300 ${isActive ? 'scale-110' : 'text-muted-foreground group-hover:text-primary'}`} />
                      {!isCollapsed && <span className={`text-sm tracking-tight ${isActive ? 'font-black' : 'font-semibold text-muted-foreground group-hover:text-foreground'}`}>{item.title}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </div>
      </SidebarContent>

      <SidebarFooter className={`border-t border-border/20 p-6 transition-all duration-300 flex flex-col items-center ${isCollapsed ? 'px-0' : 'px-6'}`}>
        <div className={`flex items-center gap-4 transition-all duration-300 ${isCollapsed ? 'justify-center w-full' : ''}`}>
          <div className="relative group cursor-pointer">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 font-black shadow-sm group-hover:shadow-md transition-all">
              {user.name?.[0] || "U"}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-green-500 shadow-sm" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col animate-in-fade">
              <span className="text-sm font-black leading-tight text-foreground">{user.name}</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1 font-bold">
                {user.role === 'ADMIN' ? 'Administrator' :
                  user.role === 'MANAGER' ? 'Manager' :
                    user.role === 'SALES' ? 'Sales Representative' :
                      user.role === 'WAREHOUSE' ? 'Inventory' : user.role}
              </span>
            </div>
          )}
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar >
  )
}
