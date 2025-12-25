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
    History,
    Boxes,
    ArrowLeftRight,
} from "lucide-react"

export const mainNavItems = [
    { title: "Clients", href: "/dashboard/customers", icon: Users },
    { title: "Fournisseurs", href: "/dashboard/suppliers", icon: Building2 },
    { title: "Produits", href: "/dashboard/products", icon: Package },
    { title: "Entrepôts", href: "/dashboard/warehouses", icon: Warehouse },
    { title: "Employés", href: "/dashboard/workers", icon: HardHat },
]

export const salesNavItems = [
    { title: "Devis", href: "/dashboard/sales/quotes", icon: FileText },
    { title: "Bons de Livraison", href: "/dashboard/sales/delivery-notes", icon: Truck },
    { title: "Factures", href: "/dashboard/sales/invoices", icon: Receipt },
    { title: "Paiements", href: "/dashboard/sales/payments", icon: CreditCard },
    { title: "Retours", href: "/dashboard/sales/returns", icon: RotateCcw },
]

export const purchasingNavItems = [
    { title: "Commandes", href: "/dashboard/purchase/orders", icon: ShoppingCart },
    { title: "Bons de Réception", href: "/dashboard/purchase/delivery-notes", icon: Truck },
    { title: "Factures", href: "/dashboard/purchase/invoices", icon: Receipt },
    { title: "Paiements", href: "/dashboard/purchase/payments", icon: CreditCard },
    { title: "Retours", href: "/dashboard/purchase/returns", icon: RotateCcw },
]

export const inventoryNavItems = [
    { title: "Stock Actuel", href: "/dashboard/inventory", icon: Boxes },
    { title: "Mouvements", href: "/dashboard/inventory/movements", icon: ArrowLeftRight },
]

export const adminNavItems = [
    { title: "Gestion Utilisateurs", href: "/dashboard/settings/users", icon: UserCog },
    { title: "Logs d'audit", href: "/dashboard/settings/audit-logs", icon: History },
    { title: "Paramètres", href: "/dashboard/settings", icon: Settings },
]

export const moduleNavItems = [
    { title: "Ventes", href: "/dashboard/sales", icon: Receipt, subItems: salesNavItems },
    { title: "Achats", href: "/dashboard/purchase", icon: ShoppingCart, subItems: purchasingNavItems },
    { title: "Inventaire", href: "/dashboard/inventory", icon: Boxes, subItems: inventoryNavItems },
]
