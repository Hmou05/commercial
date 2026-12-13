export type Permission =
  | "view_dashboard"
  | "manage_users"
  | "manage_customers"
  | "manage_suppliers"
  | "manage_products"
  | "manage_inventory"
  | "manage_quotes"
  | "manage_orders"
  | "manage_invoices"
  | "manage_payments"
  | "view_reports"
  | "export_data"
  | "manage_settings"

export type Role = "ADMIN" | "MANAGER" | "SALES" | "WAREHOUSE"

export const rolePermissions: Record<Role, Permission[]> = {
  ADMIN: [
    "view_dashboard",
    "manage_users",
    "manage_customers",
    "manage_suppliers",
    "manage_products",
    "manage_inventory",
    "manage_quotes",
    "manage_orders",
    "manage_invoices",
    "manage_payments",
    "view_reports",
    "export_data",
    "manage_settings",
  ],
  MANAGER: [
    "view_dashboard",
    "manage_customers",
    "manage_suppliers",
    "manage_products",
    "manage_inventory",
    "manage_quotes",
    "manage_orders",
    "manage_invoices",
    "manage_payments",
    "view_reports",
    "export_data",
  ],
  SALES: ["view_dashboard", "manage_customers", "manage_quotes", "manage_invoices", "manage_payments", "view_reports"],
  WAREHOUSE: ["view_dashboard", "manage_inventory", "view_reports"],
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) || false
}

export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p))
}

export function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(role, p))
}
