import { Database, FolderKanban, Settings, ShoppingCart, TrendingUp, Wrench, type LucideIcon } from "lucide-react"
import {
    dataNavItems,
    projectsNavItems,
    salesNavItems,
    purchasingNavItems,
    adminNavItems,
    toolsNavItems,
} from "./navigation"

// One row of object tabs per module, Lightning-style: the module's
// navigation entries verbatim (single source of truth in lib/navigation.ts).
// The dashboard itself lives behind the home icon in the header, not a tab.
export interface ModuleTab {
    title: string
    href: string
    icon: import("lucide-react").LucideIcon
}

interface NavItem {
    title: string
    href: string
    icon: import("lucide-react").LucideIcon
}

const navByModule: Record<string, NavItem[]> = {
    data: dataNavItems,
    projects: projectsNavItems,
    sales: salesNavItems,
    purchase: purchasingNavItems,
    settings: adminNavItems,
    tools: toolsNavItems,
}

// Where each module switch lands: the module hub page when one exists.
export const moduleLandings: Record<string, string> = {
    data: "/dashboard",
    projects: "/dashboard/projects",
    sales: "/dashboard/sales",
    purchase: "/dashboard/purchase",
    settings: "/dashboard/settings",
    tools: "/dashboard/tools",
}

export function tabsForModule(module: string): ModuleTab[] {
    const items: NavItem[] = navByModule[module] ?? navByModule.data
    return items.map((item) => ({ title: item.title, href: item.href, icon: item.icon }))
}

// Distinct icon per module group, used by the header switcher.
export const moduleIcons: Record<string, LucideIcon> = {
    data: Database,
    projects: FolderKanban,
    sales: TrendingUp,
    purchase: ShoppingCart,
    settings: Settings,
    tools: Wrench,
}

export const moduleLabels: Record<string, string> = {
    data: "Données",
    projects: "Projets",
    sales: "Ventes",
    purchase: "Achats",
    settings: "Admin",
    tools: "Outils",
}

export const MODULES = ["data", "projects", "sales", "purchase", "settings", "tools"] as const
export type ModuleKey = (typeof MODULES)[number]
