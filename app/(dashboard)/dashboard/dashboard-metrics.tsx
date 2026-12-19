"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Users,
    ShoppingCart,
    Package,
    TrendingUp,
    ArrowUpRight,
    ArrowDownRight,
    DollarSign,
    Briefcase,
    Receipt,
    Wallet
} from "lucide-react"
import { useDensity } from "./density"

interface DashboardMetricsProps {
    metrics: {
        totalRevenue: number
        pendingInvoices: number
        totalCustomers: number
        totalProducts: number
        outstandingBalance: number
    }
}

interface MetricCardProps {
    title: string
    value: string
    description: string
    icon: any
    trend?: {
        value: string
        positive: boolean
    }
    index: number
}

function MetricCard({ title, value, description, icon: Icon, trend, index }: MetricCardProps) {
    const { density } = useDensity()
    const compact = density === "compact"

    return (
        <Card
            className={
                compact
                    ? "bg-card border border-border shadow-sm rounded-lg py-3 px-3.5"
                    : "bg-card border border-border shadow-sm transition-colors rounded-lg p-4"
            }
        >
            <CardHeader
                className={
                    compact
                        ? "flex flex-row items-center gap-2 pb-1.5 space-y-0 px-3.5"
                        : "flex flex-row items-center gap-3 pb-2 space-y-0"
                }
            >
                <div
                    className={
                        compact
                            ? "p-1.5 bg-primary/10 text-primary rounded-lg"
                            : "p-2.5 bg-primary/10 text-primary rounded-xl shadow-inner"
                    }
                >
                    <Icon className="h-4 w-4" />
                </div>
                <CardTitle className="text-xs font-medium text-muted-foreground">
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className={compact ? "pt-0 px-3.5" : "pt-2"}>
                <div className={`font-semibold tracking-tight text-foreground flex items-baseline gap-2 ${compact ? "text-xl" : "text-4xl"}`}>
                    {value}
                </div>
                <div className={`flex items-center ${compact ? "gap-2 mt-1.5" : "gap-3 mt-4"}`}>
                    {trend && (
                        <div className={`flex items-center rounded-full text-xs font-semibold shadow-sm ${compact ? "gap-1 px-2 py-0.5" : "gap-1.5 px-2.5 py-1"} ${trend.positive ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}`}>
                            {trend.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {trend.value}
                        </div>
                    )}
                    <span className="text-xs font-bold text-muted-foreground/60 uppercase tracking-wider">{description}</span>
                </div>
            </CardContent>
        </Card>
    )
}

export function DashboardMetrics({ metrics }: DashboardMetricsProps) {
    const { density } = useDensity()
    const compact = density === "compact"

    const data = [
        {
            title: "Revenue (TTC)",
            value: metrics.totalRevenue.toLocaleString() + " DH",
            description: "Total sales volume",
            icon: DollarSign,
            trend: { value: "+100%", positive: true },
        },
        {
            title: "Outstanding",
            value: metrics.outstandingBalance.toLocaleString() + " DH",
            description: "Unpaid balance",
            icon: Wallet,
            trend: { value: "Action req.", positive: false },
        },
        {
            title: "Pending Invoices",
            value: String(metrics.pendingInvoices),
            description: "Awaiting payment",
            icon: Receipt,
            trend: { value: "Follow up", positive: false },
        },
        {
            title: "Total Clients",
            value: String(metrics.totalCustomers),
            description: "Partner ecosystem",
            icon: Users,
            trend: { value: "Growing", positive: true },
        },
        {
            title: "Products",
            value: String(metrics.totalProducts),
            description: "Catalog size",
            icon: Package,
            trend: { value: "Active", positive: true },
        },
    ]

    return (
        <div className={`grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 ${compact ? "gap-3" : "gap-8"}`}>
            {data.map((metric, i) => (
                <MetricCard key={metric.title} {...metric} index={i} />
            ))}
        </div>
    )
}
