import type { Permission } from "./permissions"
import {
    Users,
    Building2,
    Package,
    Warehouse,
    FileText,
    ShoppingCart,
    Receipt,
    CreditCard,
    Settings,
    Truck,
    RotateCcw,
    UserCog,
    HardHat,
    History,
    ArrowLeftRight,
    Wallet,
    BarChart3,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

export interface NavItem {
    title: string
    href: string
    icon: LucideIcon
    requiredPermission?: Permission
}

export const dataNavItems: NavItem[] = [
    { title: "Clients", href: "/dashboard/customers", icon: Users, requiredPermission: "manage_customers" },
    { title: "Fournisseurs", href: "/dashboard/suppliers", icon: Building2, requiredPermission: "manage_suppliers" },
    { title: "Produits", href: "/dashboard/products", icon: Package, requiredPermission: "manage_products" },
    { title: "Mouvements", href: "/dashboard/inventory/movements", icon: ArrowLeftRight, requiredPermission: "manage_inventory" },
    { title: "Employés", href: "/dashboard/workers", icon: HardHat },
    { title: "Entrepôts", href: "/dashboard/warehouses", icon: Warehouse, requiredPermission: "manage_inventory" },
]

export const salesNavItems: NavItem[] = [
    { title: "Devis", href: "/dashboard/sales/quotes", icon: FileText, requiredPermission: "manage_quotes" },
    { title: "Bons de Livraison", href: "/dashboard/sales/delivery-notes", icon: Truck, requiredPermission: "manage_invoices" },
    { title: "Factures", href: "/dashboard/sales/invoices", icon: Receipt, requiredPermission: "manage_invoices" },
    { title: "Paiements", href: "/dashboard/sales/payments", icon: CreditCard, requiredPermission: "manage_payments" },
    { title: "Trésorerie", href: "/dashboard/finance", icon: Wallet, requiredPermission: "manage_payments" },
    { title: "Retours", href: "/dashboard/sales/returns", icon: RotateCcw, requiredPermission: "manage_invoices" },
    { title: "Journal", href: "/dashboard/sales/journal", icon: History, requiredPermission: "manage_invoices" },
]

export const purchasingNavItems: NavItem[] = [
    { title: "Commandes", href: "/dashboard/purchase/orders", icon: ShoppingCart, requiredPermission: "manage_orders" },
    { title: "Bons de Réception", href: "/dashboard/purchase/delivery-notes", icon: Truck, requiredPermission: "manage_orders" },
    { title: "Factures", href: "/dashboard/purchase/invoices", icon: Receipt, requiredPermission: "manage_invoices" },
    { title: "Paiements", href: "/dashboard/purchase/payments", icon: CreditCard, requiredPermission: "manage_payments" },
    { title: "Retours", href: "/dashboard/purchase/returns", icon: RotateCcw, requiredPermission: "manage_orders" },
    { title: "Journal", href: "/dashboard/purchase/journal", icon: History, requiredPermission: "manage_invoices" },
]

export const adminNavItems: NavItem[] = [
    { title: "Finance Hub", href: "/dashboard/finance", icon: Wallet, requiredPermission: "manage_payments" },
    { title: "Rapport Paiements", href: "/dashboard/finance/payments-report", icon: BarChart3, requiredPermission: "manage_payments" },
    { title: "Rapports", href: "/dashboard/reports", icon: BarChart3, requiredPermission: "view_reports" },
    { title: "Gestion Utilisateurs", href: "/dashboard/settings/users", icon: UserCog, requiredPermission: "manage_users" },
    { title: "Logs d'audit", href: "/dashboard/settings/audit-logs", icon: History, requiredPermission: "manage_settings" },
    { title: "Paramètres", href: "/dashboard/settings", icon: Settings, requiredPermission: "manage_settings" },
]
