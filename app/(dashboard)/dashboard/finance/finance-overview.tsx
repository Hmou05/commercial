"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
    ArrowUpCircle,
    Clock,
    AlertCircle,
    TrendingUp,
    Receipt,
    Banknote,
} from "lucide-react"
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
    ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart"
import type { ForecastDay } from "../finance/payments-report/actions"

interface FinanceOverviewProps {
    stats: {
        totalOutstanding: number
        totalOverdue: number
        totalPaid: number
        totalSales: number
        collectionRate: number
    }
    agingData: Array<{
        period: string
        amount: number
        count: number
        color: string
    }>
    forecast: ForecastDay[]
    accountBalance: number
}

const balanceChartConfig = {
    balance: {
        label: "Solde prévu",
        color: "#3b82f6",
    },
} satisfies ChartConfig

export function FinanceOverview({ stats, agingData, forecast, accountBalance }: FinanceOverviewProps) {
    return (
        <div className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-card border border-border shadow-sm shadow-sm border-none">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Total Sales</CardTitle>
                        <Receipt className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold">{stats.totalSales.toLocaleString()} MAD</div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <TrendingUp className="h-3 w-3 text-green-500" />
                            All-time revenue (TTC)
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-card border border-border shadow-sm shadow-sm border-none">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Outstanding</CardTitle>
                        <Clock className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-amber-600">{stats.totalOutstanding.toLocaleString()} MAD</div>
                        <p className="text-xs text-muted-foreground mt-1">Pending payments</p>
                    </CardContent>
                </Card>

                <Card className="bg-card border border-border shadow-sm shadow-sm border-none">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Overdue</CardTitle>
                        <AlertCircle className="h-4 w-4 text-destructive" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-destructive">{stats.totalOverdue.toLocaleString()} MAD</div>
                        <p className="text-xs text-muted-foreground mt-1">Due date passed</p>
                    </CardContent>
                </Card>

                <Card className="bg-card border border-border shadow-sm shadow-sm border-none">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Collection Rate</CardTitle>
                        <ArrowUpCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-green-600">{stats.collectionRate.toFixed(1)}%</div>
                        <div className="mt-2 text-muted-foreground">
                            <Progress value={stats.collectionRate} className="h-1" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-7">
                <Card className="lg:col-span-4 bg-card border border-border shadow-sm shadow-sm border-none">
                    <CardHeader>
                        <CardTitle className="text-sm font-bold flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            Aging Analysis (Accounts Receivable)
                        </CardTitle>
                        <CardDescription className="text-xs">Distribution of unpaid invoices by age</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            {agingData.map((item) => (
                                <div key={item.period} className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold">{item.period}</span>
                                        <span className="font-semibold">{item.amount.toLocaleString()} MAD ({item.count} invoices)</span>
                                    </div>
                                    <div className="relative h-4 w-full rounded-full bg-muted overflow-hidden">
                                        <div
                                            className={`absolute left-0 top-0 h-full rounded-full transition-all duration-500 ${item.color}`}
                                            style={{ width: `${(item.amount / stats.totalOutstanding) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-3 bg-card border border-border shadow-sm shadow-sm border-none">
                    <CardHeader>
                        <CardTitle className="text-sm font-bold">Payment Health</CardTitle>
                        <CardDescription className="text-xs">Overall status of your receivables</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center pt-8">
                        <div className="relative flex items-center justify-center">
                            <div className="flex flex-col items-center">
                                <span className="text-4xl font-semibold">{(stats.totalPaid / stats.totalSales * 100).toFixed(0)}%</span>
                                <span className="text-xs uppercase font-bold text-muted-foreground mt-1 text-center">of total revenue<br />collected</span>
                            </div>
                            {/* Visual indicator could go here */}
                        </div>
                        <div className="w-full mt-12 space-y-4">
                            <div className="flex items-center justify-between text-xs p-3 bg-card border border-border shadow-sm rounded-xl">
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-green-500" />
                                    <span>Paid</span>
                                </div>
                                <span className="font-semibold">{stats.totalPaid.toLocaleString()} MAD</span>
                            </div>
                            <div className="flex items-center justify-between text-xs p-3 bg-card border border-border shadow-sm rounded-xl">
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-amber-500" />
                                    <span>Current</span>
                                </div>
                                <span className="font-semibold">{(stats.totalOutstanding - stats.totalOverdue).toLocaleString()} MAD</span>
                            </div>
                            <div className="flex items-center justify-between text-xs p-3 bg-card border border-border shadow-sm rounded-xl border border-destructive/20 bg-destructive/5 text-destructive">
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-destructive" />
                                    <span>Overdue</span>
                                </div>
                                <span className="font-semibold">{stats.totalOverdue.toLocaleString()} MAD</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Banknote className="h-5 w-5" />
                        Évolution du Solde - 5 Mois
                    </CardTitle>
                    <CardDescription>
                        Projection basée sur les factures impayées (échéances) et les frais bancaires
                        {accountBalance > 0 && <> — Solde actuel : {accountBalance.toLocaleString("fr-FR")} MAD</>}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={balanceChartConfig} className="h-[350px] w-full">
                        <LineChart
                            accessibilityLayer
                            data={forecast.map((d) => ({
                                label: d.dateLabel,
                                balance: Math.round(d.balance * 100) / 100,
                            }))}
                        >
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="label"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                interval={Math.max(1, Math.floor(forecast.length / 10))}
                                tickFormatter={(value, index) => {
                                    const day = forecast[index]
                                    return day && new Date(day.date).getDate() === 1 ? day.dateLabel : ""
                                }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value: number) => `${(value / 1000).toFixed(0)}k`}
                                domain={[
                                    Math.min(...forecast.map((d) => d.balance), 0) < 0
                                        ? Math.min(...forecast.map((d) => d.balance)) * 1.1
                                        : 0,
                                    "auto",
                                ]}
                            />
                            <ChartTooltip
                                content={
                                    <ChartTooltipContent
                                        formatter={(value: any) =>
                                            new Intl.NumberFormat("fr-FR", {
                                                style: "currency",
                                                currency: "MAD",
                                            }).format(Number(value))
                                        }
                                    />
                                }
                            />
                            <Line
                                type="monotone"
                                dataKey="balance"
                                stroke="var(--color-balance)"
                                strokeWidth={2}
                                dot={false}
                                activeDot={{ r: 4 }}
                            />
                        </LineChart>
                    </ChartContainer>
                </CardContent>
            </Card>
        </div>
    )
}
