"use client"

import { useEffect, useState } from "react"
import { getProductPriceHistory } from "./price-actions"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
    ReferenceLine
} from "recharts"
import { format } from "date-fns"
import { Loader2, TrendingDown, TrendingUp, AlertCircle } from "lucide-react"

interface PriceHistoryProps {
    productId: number
    productName: string
    currentPrice: number
}

export function PriceHistory({ productId, productName, currentPrice }: PriceHistoryProps) {
    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function load() {
            const history = await getProductPriceHistory(productId)
            setData(history)
            setLoading(false)
        }
        load()
    }, [productId])

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (data.length === 0) {
        return (
            <div className="flex flex-col h-64 items-center justify-center text-muted-foreground gap-2">
                <AlertCircle className="h-8 w-8 opacity-20" />
                <p>No purchase history found for this product.</p>
            </div>
        )
    }

    const latestPrice = data[data.length - 1].price
    const priceDiff = latestPrice - currentPrice
    const isHigher = priceDiff > 0

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-card border border-border shadow-sm p-4 rounded-lg">
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Current WAC</p>
                    <p className="text-xl font-semibold">{currentPrice.toLocaleString()} MAD</p>
                </div>
                <div className="bg-card border border-border shadow-sm p-4 rounded-lg">
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Last Purchase</p>
                    <div className="flex items-center gap-2">
                        <p className="text-xl font-semibold">{latestPrice.toLocaleString()} MAD</p>
                        {priceDiff !== 0 && (
                            <div className={`flex items-center text-xs font-bold ${isHigher ? 'text-destructive' : 'text-green-600'}`}>
                                {isHigher ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                {Math.abs(priceDiff).toFixed(2)}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="h-72 w-full bg-card border border-border shadow-sm p-4 rounded-lg">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(str) => format(new Date(str), "dd/MM")}
                            tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(val) => `${val}`}
                        />
                        <Tooltip
                            content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                    const d = payload[0].payload
                                    return (
                                        <div className="bg-card border border-border shadow-sm p-3 rounded-xl shadow-2xl border-none ">
                                            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">{format(new Date(d.date), "dd/MM/yyyy")}</p>
                                            <p className="text-xs font-semibold">{d.price.toLocaleString()} MAD</p>
                                            <p className="text-xs font-bold text-primary mt-1">{d.supplier}</p>
                                            <p className="text-xs text-muted-foreground">Doc: {d.document}</p>
                                        </div>
                                    )
                                }
                                return null
                            }}
                        />
                        <Legend verticalAlign="top" height={36} />
                        <Line
                            type="monotone"
                            dataKey="price"
                            name="Purchase Price"
                            stroke="var(--primary)"
                            strokeWidth={4}
                            dot={{ r: 4, fill: 'var(--primary)', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6, strokeWidth: 0 }}
                        />
                        <ReferenceLine y={currentPrice} stroke="orange" strokeDasharray="3 3" label={{ value: 'Current', position: 'right', fontSize: 10, fill: 'orange', fontWeight: 'bold' }} />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-2">Recent Supplier Quotes</p>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                    {data.slice().reverse().map((h, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-card border border-border shadow-sm rounded-xl text-xs hover:bg-card/70 transition-all">
                            <div className="flex flex-col">
                                <span className="font-bold">{h.supplier}</span>
                                <span className="text-xs text-muted-foreground">{format(new Date(h.date), "dd/MM/yyyy")}</span>
                            </div>
                            <span className="font-semibold">{h.price.toLocaleString()} MAD</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
