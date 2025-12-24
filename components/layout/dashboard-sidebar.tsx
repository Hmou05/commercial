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
} from "@/components/ui/sidebar"
import {
  LayoutDashboard,
  Users,
  Building2,
  Package,
  Warehouse,
  FileText,
  ShoppingCart,
  Receipt,
  CreditCard,
  TrendingUp,
  Settings,
  Truck,
  RotateCcw,
  UserCog,
  HardHat,
} from "lucide-react"
import type { UserSession } from "@/lib/types"

interface DashboardSidebarProps {
  user: UserSession
}

const mainNavItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Customers", href: "/dashboard/customers", icon: Users },
  { title: "Suppliers", href: "/dashboard/suppliers", icon: Building2 },
  { title: "Products", href: "/dashboard/products", icon: Package },
  { title: "Warehouses", href: "/dashboard/warehouses", icon: Warehouse },
  { title: "Workers", href: "/dashboard/workers", icon: HardHat },
]

const salesNavItems = [
  { title: "Quotes", href: "/dashboard/sales/quotes", icon: FileText },
  { title: "Delivery Notes", href: "/dashboard/sales/delivery-notes", icon: Truck },
  { title: "Invoices", href: "/dashboard/sales/invoices", icon: Receipt },
  { title: "Payments", href: "/dashboard/sales/payments", icon: CreditCard },
  { title: "Returns", href: "/dashboard/sales/returns", icon: RotateCcw },
]

const purchasingNavItems = [
  { title: "Order Notes", href: "/dashboard/purchase/orders", icon: ShoppingCart },
  { title: "Delivery Notes", href: "/dashboard/purchase/delivery-notes", icon: Truck },
  { title: "Invoices", href: "/dashboard/purchase/invoices", icon: Receipt },
  { title: "Payments", href: "/dashboard/purchase/payments", icon: CreditCard },
  { title: "Returns", href: "/dashboard/purchase/returns", icon: RotateCcw },
]

const inventoryNavItems = [
  { title: "Stock Levels", href: "/dashboard/inventory", icon: Package },
  { title: "Movements", href: "/dashboard/inventory/movements", icon: TrendingUp },
]

const adminNavItems = [
  { title: "User Management", href: "/dashboard/settings/users", icon: UserCog },
  { title: "Categories", href: "/dashboard/settings/categories", icon: Package },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
]

export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader className="border-b px-6 py-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-semibold">
            C
          </div>
          <span className="font-semibold">Commercial</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href || pathname.startsWith(item.href + "/")}>
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Sales</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {salesNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href || pathname.startsWith(item.href + "/")}>
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Purchasing</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {purchasingNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href || pathname.startsWith(item.href + "/")}>
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Inventory</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {inventoryNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href || pathname.startsWith(item.href + "/")}>
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user.role === "ADMIN" && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminNavItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.href || pathname.startsWith(item.href + "/")}
                    >
                      <Link href={item.href}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <span className="font-semibold">{user.name?.[0] || "U"}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{user.name}</span>
            <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
