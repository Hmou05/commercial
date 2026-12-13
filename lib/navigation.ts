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

export const dataNavItems = [
    { title: "Clients", href: "/dashboard/customers", icon: Users },
    { title: "Fournisseurs", href: "/dashboard/suppliers", icon: Building2 },
    { title: "Produits", href: "/dashboard/products", icon: Package },
    { title: "Mouvements", href: "/dashboard/inventory/movements", icon: ArrowLeftRight },
    { title: "Employés", href: "/dashboard/workers", icon: HardHat },
    { title: "Entrepôts", href: "/dashboard/warehouses", icon: Warehouse },
]

export const salesNavItems = [
    { title: "Devis", href: "/dashboard/sales/quotes", icon: FileText },
    { title: "Bons de Livraison", href: "/dashboard/sales/delivery-notes", icon: Truck },
    { title: "Factures", href: "/dashboard/sales/invoices", icon: Receipt },
    { title: "Paiements", href: "/dashboard/sales/payments", icon: CreditCard },
    { title: "Trésorerie", href: "/dashboard/finance", icon: Wallet },
    { title: "Retours", href: "/dashboard/sales/returns", icon: RotateCcw },
    { title: "Journal", href: "/dashboard/sales/journal", icon: History },
]

export const purchasingNavItems = [
    { title: "Commandes", href: "/dashboard/purchase/orders", icon: ShoppingCart },
    { title: "Bons de Réception", href: "/dashboard/purchase/delivery-notes", icon: Truck },
    { title: "Factures", href: "/dashboard/purchase/invoices", icon: Receipt },
    { title: "Paiements", href: "/dashboard/purchase/payments", icon: CreditCard },
    { title: "Retours", href: "/dashboard/purchase/returns", icon: RotateCcw },
    { title: "Journal", href: "/dashboard/purchase/journal", icon: History },
]

export const adminNavItems = [
    { title: "Finance Hub", href: "/dashboard/finance", icon: Wallet },
    { title: "Rapport Paiements", href: "/dashboard/finance/payments-report", icon: BarChart3 },
    { title: "Rapports", href: "/dashboard/reports", icon: BarChart3 },
    { title: "Gestion Utilisateurs", href: "/dashboard/settings/users", icon: UserCog },
    { title: "Logs d'audit", href: "/dashboard/settings/audit-logs", icon: History },
    { title: "Paramètres", href: "/dashboard/settings", icon: Settings },
]
