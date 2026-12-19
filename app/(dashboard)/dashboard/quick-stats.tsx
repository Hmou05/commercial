"use client"

import { formatCurrency } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { DollarSign, AlertTriangle, Clock, CalendarRange } from "lucide-react"
import { useDensity } from "./density"

export function QuickStats({
  todayRevenue,
  overdueCount,
  pendingCount,
  monthRevenue,
}: {
  todayRevenue: number
  overdueCount: number
  pendingCount: number
  monthRevenue: number
}) {
  const { density } = useDensity()
  const compact = density === "compact"

  const tiles = [
    {
      label: "Aujourd'hui",
      value: formatCurrency(todayRevenue),
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-500/10",
    },
    {
      label: "Ce Mois",
      value: formatCurrency(monthRevenue),
      icon: CalendarRange,
      color: "text-blue-600",
      bg: "bg-blue-500/10",
    },
    {
      label: "En Attente",
      value: String(pendingCount),
      desc: "factures impayées",
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-500/10",
    },
    {
      label: "En Retard",
      value: String(overdueCount),
      desc: "factures échues",
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-500/10",
    },
  ]

  return (
    <div className={`grid grid-cols-2 ${compact ? "gap-2" : "gap-3"}`}>
      {tiles.map((t) => (
        <Card key={t.label} className="border-none shadow-sm bg-card border border-border shadow-sm">
          <CardContent className={compact ? "p-3" : "p-4"}>
            <div className="flex items-start justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t.label}</span>
              <div className={`p-1.5 rounded-lg ${t.bg}`}>
                <t.icon className={`h-3.5 w-3.5 ${t.color}`} />
              </div>
            </div>
            <div className={compact ? "text-sm font-bold" : "text-lg font-bold"}>{t.value}</div>
            {t.desc && <div className="text-xs text-muted-foreground mt-0.5">{t.desc}</div>}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
