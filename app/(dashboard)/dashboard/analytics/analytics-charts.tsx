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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const COLORS = ["#3b82f6", "#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a"]

interface SalesTrendChartProps {
    data: any[]
}

export function SalesTrendChart({ data }: SalesTrendChartProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Sales Trend</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="revenue" stroke="#3b82f6" name="Revenue (MAD)" />
                        <Line type="monotone" dataKey="invoiceCount" stroke="#2563eb" name="Invoice Count" yAxisId="right" />
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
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
    return (
        <Card>
            <CardHeader>
                <CardTitle>Inventory Health</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie
                            data={[
                                { name: "In Stock", value: metrics.totalProducts - metrics.lowStockCount },
                                { name: "Low Stock", value: metrics.lowStockCount - metrics.outOfStockCount },
                                { name: "Out of Stock", value: metrics.outOfStockCount },
                            ]}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, value }) => `${name}: ${value}`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                        >
                            {COLORS.map((color, index) => (
                                <Cell key={`cell-${index}`} fill={color} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    )
}
