"use client"

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts"

interface SalesTrendChartProps {
    data: any[]
}

export function SalesTrendChart({ data }: SalesTrendChartProps) {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <Tooltip
                    cursor={{ stroke: "var(--border)", strokeDasharray: "3 3" }}
                    contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        color: "var(--popover-foreground)",
                    }}
                    formatter={(value: number, name: string) => [value.toLocaleString("fr-FR"), name]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="var(--chart-1)"
                    name="Chiffre d'affaires (MAD)"
                    yAxisId="left"
                    strokeWidth={2}
                    dot={false}
                />
                <Line
                    type="monotone"
                    dataKey="invoiceCount"
                    stroke="var(--chart-2)"
                    name="Nombre de factures"
                    yAxisId="right"
                    strokeWidth={2}
                    dot={false}
                />
            </LineChart>
        </ResponsiveContainer>
    )
}

interface InventoryHealthChartProps {
    metrics: {
        totalProducts: number
        lowStockCount: number
        outOfStockCount: number
    }
}

export function InventoryHealthChart({ metrics }: InventoryHealthChartProps) {
    const inStock = Math.max(metrics.totalProducts - metrics.lowStockCount - metrics.outOfStockCount, 0)
    const data = [
        { name: "En stock", value: inStock, fill: "var(--chart-5)" },
        { name: "Stock faible", value: metrics.lowStockCount, fill: "var(--chart-2)" },
        { name: "Rupture", value: metrics.outOfStockCount, fill: "var(--destructive)" },
    ]
    return (
        <ResponsiveContainer width="100%" height={250}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name} : ${value}`}
                    outerRadius={80}
                    dataKey="value"
                >
                    {data.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                    ))}
                </Pie>
                <Tooltip
                    contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        color: "var(--popover-foreground)",
                    }}
                />
            </PieChart>
        </ResponsiveContainer>
    )
}
