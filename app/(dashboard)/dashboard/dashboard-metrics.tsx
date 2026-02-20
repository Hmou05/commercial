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
    Briefcase
} from "lucide-react"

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

export function DashboardMetrics() {
    const metrics = [
        {
            title: "Total Revenue",
            value: "$4.2M",
            description: "Target: 5M",
            icon: DollarSign,
            trend: { value: "+12.5%", positive: true },
        },
        {
            title: "New Leads",
            value: "24",
            description: "Vs Prev. Month",
            icon: Users,
            trend: { value: "+12%", positive: true },
        },
        {
            title: "Contacted",
            value: "18",
            description: "High priority",
            icon: ShoppingCart,
            trend: { value: "+12%", positive: true },
        },
        {
            title: "Negotiation",
            value: "7",
            description: "Closing soon",
            icon: Briefcase,
            trend: { value: "+09%", positive: true },
        },
        {
            title: "Closed Deals",
            value: "12",
            description: "Success rate 85%",
            icon: TrendingUp,
            trend: { value: "+12%", positive: true },
        },
    ]

    return (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {metrics.map((metric, i) => (
                <MetricCard key={metric.title} {...metric} index={i} />
            ))}
        </div>
    )
}
