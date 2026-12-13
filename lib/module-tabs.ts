import type { LucideIcon } from "lucide-react"
import { dataNavItems, salesNavItems, purchasingNavItems, adminNavItems } from "./navigation"

// One row of object tabs per module, Lightning-style: a leading
// «Tableau de bord» pointing at the module landing, then the module's
// sidebar entries verbatim (single source of truth in lib/navigation.ts).
export interface ModuleTab {
    title: string
    href: string
    icon: LucideIcon
}

interface NavItem {
    title: string
    href: string
    icon: LucideIcon
}

const navByModule: Record<string, NavItem[]> = {
    data: dataNavItems,
    sales: salesNavItems,
    purchase: purchasingNavItems,
    settings: adminNavItems,
}

const landings: Record<string, string> = {
    data: "/dashboard",
    sales: "/dashboard/sales/delivery-notes",
    purchase: "/dashboard/purchase/delivery-notes",
    settings: "/dashboard/settings",
}

export function tabsForModule(module: string): ModuleTab[] {
    const items: NavItem[] = navByModule[module] ?? navByModule.data
    return [
        { title: "Tableau de bord", href: landings[module] ?? landings.data, icon: items[0].icon },
        ...items.map((item) => ({ title: item.title, href: item.href, icon: item.icon })),
    ]
}

export const moduleLabels: Record<string, string> = {
    data: "Données",
    sales: "Ventes",
    purchase: "Achats",
    settings: "Admin",
}

export const MODULES = ["data", "sales", "purchase", "settings"] as const
export type ModuleKey = (typeof MODULES)[number]
