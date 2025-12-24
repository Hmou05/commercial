import { BarChart3, Shield, Clock } from "lucide-react"

const navItems = [
  // ... existing items ...
  {
    title: "Analytics",
    href: "/dashboard/analytics",
    icon: BarChart3,
  },
]

const adminItems = [
  {
    title: "Users",
    href: "/dashboard/admin/users",
    icon: Shield,
  },
  {
    title: "Audit Log",
    href: "/dashboard/admin/audit-log",
    icon: Clock,
  },
]

export function DashboardNav() {
  return (
    <nav>
      {/* Render navItems */}
      {/* Render adminItems */}
    </nav>
  )
}
