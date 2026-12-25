"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import {
  FileText,
  Package,
  Users,
  Truck,
  ShoppingCart,
  CreditCard,
  BarChart,
  Settings,
  Plus,
  Search,
  Wrench,
} from "lucide-react"

interface SearchResult {
  id: string
  type: string
  title: string
  subtitle?: string
  href: string
}

// Programmatic open bridge (header search button, app launcher shortcuts).
export const OPEN_COMMAND_PALETTE_EVENT = "open-command-palette"
export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT))
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  // CTRL+K to open command palette
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }

    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  // External open requests (header search trigger).
  useEffect(() => {
    const openExternal = () => setOpen(true)
    document.addEventListener(OPEN_COMMAND_PALETTE_EVENT, openExternal)
    return () => document.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, openExternal)
  }, [])

  // Debounced search
  useEffect(() => {
    if (search.length < 2) {
      setResults([])
      return
    }

    const timeoutId = setTimeout(async () => {
      setLoading(true)
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(search)}`)
        const data = await response.json()
        setResults(data.results || [])
      } catch (error) {
        console.error("Search error:", error)
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [search])

  const handleSelect = useCallback(
    (href: string) => {
      setOpen(false)
      setSearch("")
      router.push(href)
    },
    [router],
  )

  const quickActions = [
    {
      icon: Plus,
      label: "New Customer Invoice",
      shortcut: "Alt+I",
      href: "/dashboard/sales/invoices/new",
    },
    {
      icon: Plus,
      label: "New Quote",
      shortcut: "Alt+Q",
      href: "/dashboard/sales/quotes/new",
    },
    {
      icon: Plus,
      label: "New Purchase Order",
      shortcut: "Alt+P",
      href: "/dashboard/purchase/orders/new",
    },
    {
      icon: Plus,
      label: "New Product",
      shortcut: "Alt+N",
      href: "/dashboard/products",
    },
    {
      icon: Plus,
      label: "New Customer",
      href: "/dashboard/customers",
    },
  ]

  const navigationItems = [
    { icon: BarChart, label: "Dashboard", href: "/dashboard" },
    { icon: FileText, label: "Sales Invoices", href: "/dashboard/sales/invoices" },
    { icon: FileText, label: "Purchase Invoices", href: "/dashboard/purchase/invoices" },
    { icon: ShoppingCart, label: "Quotes", href: "/dashboard/sales/quotes" },
    { icon: Truck, label: "Delivery Notes", href: "/dashboard/sales/delivery-notes" },
    { icon: Package, label: "Products", href: "/dashboard/products" },
    { icon: Users, label: "Customers", href: "/dashboard/customers" },
    { icon: Users, label: "Suppliers", href: "/dashboard/suppliers" },
    { icon: CreditCard, label: "Payments", href: "/dashboard/sales/payments" },
    { icon: Settings, label: "Settings", href: "/dashboard/settings" },
    { icon: Wrench, label: "Route Planner (Outils)", href: "/dashboard/tools" },
  ]

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search invoices, products, customers..." value={search} onValueChange={setSearch} />
      <CommandList>
        <CommandEmpty>{loading ? "Searching..." : "No results found."}</CommandEmpty>

        {search.length >= 2 && results.length > 0 && (
          <>
            <CommandGroup heading="Search Results">
              {results.map((result) => (
                <CommandItem key={result.id} onSelect={() => handleSelect(result.href)}>
                  <Search className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{result.title}</span>
                    {result.subtitle && <span className="text-xs text-muted-foreground">{result.subtitle}</span>}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {search.length < 2 && (
          <>
            <CommandGroup heading="Quick Actions">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <CommandItem key={action.href} onSelect={() => handleSelect(action.href)}>
                    <Icon className="mr-2 h-4 w-4" />
                    <span>{action.label}</span>
                    {action.shortcut && (
                      <span className="ml-auto text-xs text-muted-foreground">{action.shortcut}</span>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            <CommandSeparator />

            <CommandGroup heading="Navigation">
              {navigationItems.map((item) => {
                const Icon = item.icon
                return (
                  <CommandItem key={item.href} onSelect={() => handleSelect(item.href)}>
                    <Icon className="mr-2 h-4 w-4" />
                    <span>{item.label}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  )
}
