"use client"

import { useState, useEffect, useTransition } from "react"
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths } from "date-fns"
import { CalendarIcon, Loader2, TrendingUp, TrendingDown, DollarSign, Wallet } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Charts
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
    ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart"

import { getReportData, type ReportPeriod, type ReportDataPoint, type ReportSummary } from "./actions"
import { toast } from "sonner"

const chartConfig = {
    revenue: {
        label: "Revenue",
        color: "#10b981", // Emerald 500
    },
    expenses: {
        label: "Expenses",
        color: "#ef4444", // Red 500
    },
} satisfies ChartConfig

export function ReportsClient() {
    const [period, setPeriod] = useState<ReportPeriod>("monthly")
    const [date, setDate] = useState<Date>(new Date())
    const [isLoading, startTransition] = useTransition()

    const [data, setData] = useState<ReportDataPoint[]>([])
    const [summary, setSummary] = useState<ReportSummary>({
        totalRevenue: 0,
        totalExpenses: 0,
        netProfit: 0,
        margin: 0,
    })

    // Calculate range based on period and selected date
    const getDateRange = () => {
        let from = startOfMonth(date)
        let to = endOfMonth(date)

        if (period === "daily") {
            // For daily, show selected month
            from = startOfMonth(date)
            to = endOfMonth(date)
        } else if (period === "monthly") {
            // For monthly, show selected year
            from = startOfYear(date)
            to = endOfYear(date)
        } else if (period === "yearly") {
            // For yearly, show last 5 years relative to selected date
            from = startOfYear(subMonths(date, 12 * 4)) // Go back 4 years
            to = endOfYear(date)
        }
        return { from: from.toISOString(), to: to.toISOString() }
    }

    const fetchData = () => {
        const range = getDateRange()
        startTransition(async () => {
            try {
                const result = await getReportData(period, range)
                setData(result.data)
                setSummary(result.summary)
            } catch (error) {
                toast.error("Failed to load report data")
            }
        })
    }

    // Fetch on mount and when filters change
    useEffect(() => {
        fetchData()
    }, [period, date])

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "MAD",
        }).format(amount)
    }

    return (
        <div className="space-y-8">
            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-2">
                    <Tabs value={period} onValueChange={(v) => setPeriod(v as ReportPeriod)}>
                        <TabsList className="h-10 w-fit">
                            <TabsTrigger value="daily">Daily</TabsTrigger>
                            <TabsTrigger value="monthly">Monthly</TabsTrigger>
                            <TabsTrigger value="yearly">Yearly</TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                    "w-[240px] justify-start text-left font-normal",
                                    !date && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, period === 'daily' ? "MMMM yyyy" : "yyyy") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={(d) => d && setDate(d)}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>

                    <Button variant="outline" size="icon" onClick={fetchData} disabled={isLoading}>
                        {isLoading ? <Loader2 className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(summary.totalRevenue)}</div>
                        <p className="text-xs text-muted-foreground">
                            Period total
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                        <Wallet className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(summary.totalExpenses)}</div>
                        <p className="text-xs text-muted-foreground">
                            Period total
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
                        {summary.netProfit >= 0 ? (
                            <TrendingUp className="h-4 w-4 text-green-500" />
                        ) : (
                            <TrendingDown className="h-4 w-4 text-red-500" />
                        )}
                    </CardHeader>
                    <CardContent>
                        <div className={cn("text-2xl font-bold", summary.netProfit >= 0 ? "text-green-600" : "text-red-600")}>
                            {formatCurrency(summary.netProfit)}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Profit Margin</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summary.margin.toFixed(1)}%</div>
                    </CardContent>
                </Card>
            </div>

            {/* Chart */}
            <Card>
                <CardHeader>
                    <CardTitle>Financial Overview</CardTitle>
                    <CardDescription>
                        Revenue vs Expenses over time
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="h-[350px] w-full">
                        <BarChart accessibilityLayer data={data}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                tickFormatter={(value) => {
                                    const date = new Date(value)
                                    if (period === 'daily') return format(date, 'dd')
                                    if (period === 'monthly') return format(date, 'MMM')
                                    return value
                                }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => `${value / 1000}k`}
                            />
                            <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
                            <Bar dataKey="expenses" fill="var(--color-expenses)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            {/* Data Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Detailed Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-right">Revenue</TableHead>
                                <TableHead className="text-right">Expenses</TableHead>
                                <TableHead className="text-right">Profit</TableHead>
                                <TableHead className="text-right">Margin</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.map((row) => (
                                <TableRow key={row.date}>
                                    <TableCell className="font-medium">{row.date}</TableCell>
                                    <TableCell className="text-right text-emerald-600">{formatCurrency(row.revenue)}</TableCell>
                                    <TableCell className="text-right text-red-600">{formatCurrency(row.expenses)}</TableCell>
                                    <TableCell className={cn("text-right font-bold", row.profit >= 0 ? "text-emerald-600" : "text-red-600")}>
                                        {formatCurrency(row.profit)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {row.revenue > 0 ? ((row.profit / row.revenue) * 100).toFixed(1) : "0.0"}%
                                    </TableCell>
                                </TableRow>
                            ))}
                            {data.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No data available for the selected period.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
