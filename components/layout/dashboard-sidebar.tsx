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
  mainNavItems,
  moduleNavItems,
  adminNavItems,
} from "@/lib/navigation"

interface DashboardSidebarProps {
  user: UserSession
}


export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const pathname = usePathname()
  const { state } = useSidebar()
  const isCollapsed = state === "collapsed"

  return (
    <Sidebar collapsible="icon" className="border-r-0 shadow-lg">
      <SidebarHeader className={`py-8 transition-all duration-300 flex flex-col items-center ${isCollapsed ? 'px-0' : 'px-6'}`}>
        <Link href="/dashboard" className={`flex items-center gap-3 transition-all duration-300 ${isCollapsed ? 'justify-center w-full' : ''}`}>
          <div className={`flex shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 ${isCollapsed ? 'h-9 w-9' : 'h-10 w-10'}`}>
            <LayoutDashboard className={`${isCollapsed ? 'h-5 w-5' : 'h-6 w-6'}`} />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col animate-in-fade fill-mode-forwards whitespace-nowrap">
              <span className="font-black text-lg leading-none tracking-tight">Commercial</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-bold">Gestion Commerciale</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className={isCollapsed ? "px-1" : "px-2"}>
        <div className="flex flex-col py-4">
          <SidebarMenu className="gap-1">
            {[...mainNavItems, ...moduleNavItems, ...(user.role === "ADMIN" ? adminNavItems : [])].map((item, index) => {
              const isActive = item.href === "/dashboard/settings"
                ? pathname === "/dashboard/settings"
                : pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));

              return (
                <SidebarMenuItem key={item.href} style={{ animationDelay: `${index * 50}ms` }} className="animate-in-slide-up opacity-0 fill-mode-forwards">
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={isCollapsed ? item.title : undefined}
                    className={`h-11 rounded-xl data-[active=true]:bg-primary data-[active=true]:text-primary-foreground hover:bg-secondary/80 transition-all duration-300 hover:translate-x-1 group ${isCollapsed ? 'px-0 justify-center' : 'px-4'}`}
                  >
                    <Link
                      href={
                        isActive
                          ? pathname
                          : 'subItems' in item && Array.isArray(item.subItems) && item.subItems.length > 0
                            ? item.subItems[0].href
                            : item.href
                      }
                      className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : ''}`}
                    >
                      <item.icon className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110" />
                      {!isCollapsed && <span className="font-semibold text-sm">{item.title}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </div>
      </SidebarContent>

      <SidebarFooter className={`border-t p-4 transition-all duration-300 flex flex-col items-center ${isCollapsed ? 'px-0' : 'px-4'}`}>
        <div className={`flex items-center gap-3 transition-all duration-300 ${isCollapsed ? 'justify-center w-full' : ''}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20 font-black">
            {user.name?.[0] || "U"}
          </div>
          {!isCollapsed && (
            <div className="flex flex-col animate-in-fade">
              <span className="text-sm font-black leading-none">{user.name}</span>
              <span className="text-[10px] text-muted-foreground capitalize mt-1 font-bold">
                {user.role === 'ADMIN' ? 'Administrateur' :
                  user.role === 'MANAGER' ? 'Gestionnaire' :
                    user.role === 'SALES' ? 'Vendeur' :
                      user.role === 'WAREHOUSE' ? 'Magasinier' : user.role}
              </span>
            </div>
          )}
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar >
  )
}
