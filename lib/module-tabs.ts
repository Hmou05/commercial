import { LayoutDashboard, type LucideIcon } from "lucide-react"
import { dataNavItems, salesNavItems, purchasingNavItems, adminNavItems } from "./navigation"

// One row of object tabs per module, Lightning-style: a leading
// «Tableau de bord» pointing at the global dashboard (so it never
// duplicates a module entry), then the module's sidebar entries verbatim
// (single source of truth in lib/navigation.ts).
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

// Where each module switch lands: the module hub page when one exists.
export const moduleLandings: Record<string, string> = {
    data: "/dashboard",
    sales: "/dashboard/sales",
    purchase: "/dashboard/purchase",
    settings: "/dashboard/settings",
}

export function tabsForModule(module: string): ModuleTab[] {
    const items: NavItem[] = navByModule[module] ?? navByModule.data
    return [
        { title: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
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
