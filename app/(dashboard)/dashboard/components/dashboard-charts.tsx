"use client"

import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    XAxis,
    YAxis,
    Legend,
    Area,
    AreaChart,
    Tooltip
} from "recharts"
import { TrendingUp } from "lucide-react"
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig
} from "@/components/ui/chart"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

interface DashboardChartsProps {
    financialTrends: any[]
    categoryDistribution: any[]
    customerGrowth: any[]
    warehouseStock: any[]
}

const financialConfig = {
    revenue: {
        label: "Sales",
        color: "var(--primary)",
    },
    expenses: {
        label: "Purchases",
        color: "var(--accent)",
    },
} satisfies ChartConfig

const stockConfig = {
    qty: {
        label: "Stock Qty",
    },
} satisfies ChartConfig

const COLORS = ["#15b392", "#ffe66d", "#1a535c", "#4ecdc4", "#ff6b6b"]

export function DashboardCharts({
    financialTrends,
    categoryDistribution,
    customerGrowth,
    warehouseStock
}: DashboardChartsProps) {
    return (
        <div className="grid gap-8">
            <Card className="border-none shadow-sm overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between pb-8">
                    <div>
                        <CardTitle className="text-sm font-bold flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-primary" />
                            Performance Statistics
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">Real-time business growth data</CardDescription>
                    </div>
                    <div className="flex items-center gap-4 text-xs uppercase tracking-widest font-bold">
                        <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>Sales</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-accent" />
                            <span>Purchases</span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={financialConfig} className="aspect-[4/1.2] w-full">
                        <BarChart data={financialTrends} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis
                                dataKey="month"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={12}
                                tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                            />
                            <Tooltip
                                cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        return (
                                            <div className="bg-card border border-border shadow-sm p-3 rounded-xl border-none shadow-2xl ">
                                                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">{payload[0].payload.month}</p>
                                                <div className="space-y-1.5">
                                                    {payload.map((entry: any, index: number) => (
                                                        <div key={index} className="flex items-center gap-3">
                                                            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                                            <span className="text-xs font-bold">{entry.name}:</span>
                                                            <span className="text-xs font-semibold ml-auto">{entry.value.toLocaleString()}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <Bar
                                dataKey="revenue"
                                fill="var(--color-revenue)"
                                radius={[6, 6, 0, 0]}
                                barSize={28}
                                className="transition-all duration-300 hover:opacity-80"
                            />
                            <Bar
                                dataKey="expenses"
                                fill="var(--color-expenses)"
                                radius={[6, 6, 0, 0]}
                                barSize={28}
                                className="transition-all duration-300 hover:opacity-80"
                            />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-8">
                <Card className="border-none shadow-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Category Distribution</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 pb-0">
                        <ChartContainer
                            config={{}}
                            className="mx-auto aspect-square max-h-[220px]"
                        >
                            <PieChart>
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent hideLabel />}
                                />
                                <Pie
                                    data={categoryDistribution}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={50}
                                    strokeWidth={8}
                                    stroke="#fff"
                                >
                                    {categoryDistribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ChartContainer>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Warehouse Capacity</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 pb-0">
                        <ChartContainer
                            config={stockConfig}
                            className="mx-auto aspect-square max-h-[220px]"
                        >
                            <BarChart data={warehouseStock}>
                                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    tickMargin={10}
                                    axisLine={false}
                                    tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }}
                                />
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent hideLabel />}
                                />
                                <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={20} />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
