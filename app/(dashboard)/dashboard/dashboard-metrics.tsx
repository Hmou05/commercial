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
    return (
        <Card
            className={`glass group hover:shadow-2xl transition-all duration-700 border-none rounded-[2.5rem] p-2 animate-in-slide-up opacity-0 fill-mode-forwards stagger-${(index % 6) + 1}`}
        >
            <CardHeader className="flex flex-row items-center gap-3 pb-2 space-y-0">
                <div className="p-2.5 bg-primary/10 text-primary rounded-xl group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-500 shadow-inner">
                    <Icon className="h-4 w-4" />
                </div>
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground group-hover:text-primary transition-colors duration-300">
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
                <div className="text-4xl font-black tracking-tight text-foreground flex items-baseline gap-2">
                    {value}
                </div>
                <div className="flex items-center gap-3 mt-4">
                    {trend && (
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black shadow-sm ${trend.positive ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}`}>
                            {trend.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {trend.value}
                        </div>
                    )}
                    <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">{description}</span>
                </div>
            </CardContent>
        </Card>
    )
}

export function DashboardMetrics({ metrics }: DashboardMetricsProps) {
    const data = [
        {
            title: "Revenue (TTC)",
            value: metrics.totalRevenue.toLocaleString() + " MAD",
            description: "Total sales volume",
            icon: DollarSign,
            trend: { value: "+100%", positive: true },
        },
        {
            title: "Outstanding",
            value: metrics.outstandingBalance.toLocaleString() + " MAD",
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
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {data.map((metric, i) => (
                <MetricCard key={metric.title} {...metric} index={i} />
            ))}
        </div>
    )
}
