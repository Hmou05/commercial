"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus, FileText, Receipt, Truck, ShoppingCart, Users, Building2, Package } from "lucide-react"

const salesItems = [
  {
    icon: FileText,
    label: "Quote",
    href: "/dashboard/sales/quotes/new",
    shortcut: "Alt+Q",
  },
  {
    icon: Truck,
    label: "Delivery Note",
    href: "/dashboard/sales/delivery-notes/new",
  },
  {
    icon: Receipt,
    label: "Invoice",
    href: "/dashboard/sales/invoices/new",
    shortcut: "Alt+I",
  },
]

const purchasingItems = [
  {
    icon: ShoppingCart,
    label: "Purchase Order",
    href: "/dashboard/purchase/orders/new",
    shortcut: "Alt+P",
  },
  {
    icon: Truck,
    label: "Delivery Note",
    href: "/dashboard/purchase/delivery-notes/new",
  },
  {
    icon: Receipt,
    label: "Invoice",
    href: "/dashboard/purchase/invoices/new",
  },
]

const generalItems = [
  {
    icon: Users,
    label: "Customer",
    href: "/dashboard/customers/new",
  },
  {
    icon: Building2,
    label: "Supplier",
    href: "/dashboard/suppliers/new",
  },
  {
    icon: Package,
    label: "Product",
    href: "/dashboard/products/new",
    shortcut: "Alt+N",
  },
]

export function QuickCreateMenu() {
  const router = useRouter()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Create</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Sales</DropdownMenuLabel>
        <DropdownMenuGroup>
          {salesItems.map((item) => {
            const Icon = item.icon
            return (
              <DropdownMenuItem key={item.href} onClick={() => router.push(item.href)} className="cursor-pointer">
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.label}</span>
                {item.shortcut && <span className="ml-auto text-xs text-muted-foreground">{item.shortcut}</span>}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuLabel>Purchasing</DropdownMenuLabel>
        <DropdownMenuGroup>
          {purchasingItems.map((item) => {
            const Icon = item.icon
            return (
              <DropdownMenuItem key={item.href} onClick={() => router.push(item.href)} className="cursor-pointer">
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.label}</span>
                {item.shortcut && <span className="ml-auto text-xs text-muted-foreground">{item.shortcut}</span>}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuLabel>General</DropdownMenuLabel>
        <DropdownMenuGroup>
          {generalItems.map((item) => {
            const Icon = item.icon
            return (
              <DropdownMenuItem key={item.href} onClick={() => router.push(item.href)} className="cursor-pointer">
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.label}</span>
                {item.shortcut && <span className="ml-auto text-xs text-muted-foreground">{item.shortcut}</span>}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
