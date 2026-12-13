import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { Settings, CreditCard, Bell, Lock, Zap, BarChart3, BookPlus, LayoutTemplate, Keyboard } from "lucide-react"
import PageHeader from "@/components/layout/PageHeader"

export default async function SettingsPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const settingsCategories = [
    {
      title: "System Settings",
      description: "Configure system preferences and company information",
      href: "/dashboard/settings/system",
      icon: Settings,
    },
    {
      title: "Payment Methods",
      description: "Manage payment methods and payment gateways",
      href: "/dashboard/settings/payment-methods",
      icon: CreditCard,
    },
    {
      title: "Categories",
      description: "Manage categories",
      href: "/dashboard/settings/categories",
      icon: BookPlus,
    },
    {
      title: "Tax Configuration",
      description: "Set up tax rates and tax rules",
      href: "/dashboard/settings/tax",
      icon: BarChart3,
    },
    {
      title: "Notifications",
      description: "Configure notification preferences and alerts",
      href: "/dashboard/settings/notifications",
      icon: Bell,
    },
    {
      title: "Security",
      description: "Manage security settings and access control",
      href: "/dashboard/settings/security",
      icon: Lock,
    },
    {
      title: "Performance",
      description: "Monitor and optimize system performance",
      href: "/dashboard/settings/performance",
      icon: Zap,
    },
    {
      title: "Document Templates",
      description: "Customize print templates for documents",
      href: "/dashboard/settings/templates",
      icon: LayoutTemplate,
    },
    {
      title: "Keyboard Shortcuts",
      description: "View and customize keyboard shortcuts",
      href: "/dashboard/settings/shortcuts",
      icon: Keyboard,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage system configuration and preferences" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {settingsCategories.map((category) => {
          const Icon = category.icon
          return (
            <Link key={category.href} href={category.href}>
              <Card className="h-full hover:border-primary transition-colors cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Icon className="h-5 w-5" />
                        {category.title}
                      </CardTitle>
                      <CardDescription>{category.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
