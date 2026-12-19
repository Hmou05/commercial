"use client"

import { formatCurrency } from "@/lib/utils"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp } from "lucide-react"
import { useDensity } from "./density"

interface SalesTrendChartProps {
  data: { month: string; revenue: number; invoiceCount: number }[]
}

export function SalesTrendChart({ data }: SalesTrendChartProps) {
  const { density } = useDensity()
  const compact = density === "compact"

  return (
    <Card className="border-none shadow-sm bg-card border border-border shadow-sm">
      <CardHeader className={`flex flex-row items-center justify-between ${compact ? "pb-3" : "pb-6"}`}>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-bold">Évolution des Ventes</CardTitle>
        </div>
        <div className="flex items-center gap-4 text-xs uppercase tracking-wider font-medium text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-primary" />
            <span>CA (TTC)</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={compact ? 190 : 280}>
          <AreaChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" opacity={0.4} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={compact ? 8 : 12}
              tick={{ fontSize: 10, fontWeight: 600, fill: "var(--muted-foreground)" }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fontWeight: 600, fill: "var(--muted-foreground)" }}
              tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              cursor={{ stroke: "var(--border)", strokeDasharray: "3 3" }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-card border border-border shadow-sm p-3 rounded-lg border-none shadow-xl text-xs">
                      <p className="font-bold text-muted-foreground mb-2">{label}</p>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                          <span className="font-medium">CA:</span>
                          <span className="font-bold">
                            {formatCurrency(Number(payload[0].value))}
                          </span>
                        </div>
                        {payload[0]?.payload?.invoiceCount !== undefined && (
                          <div className="text-muted-foreground">
                            {payload[0].payload.invoiceCount} facture{payload[0].payload.invoiceCount > 1 ? "s" : ""}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                }
                return null
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="var(--primary)"
              strokeWidth={2}
              fill="url(#revenueGradient)"
              dot={false}
              activeDot={{ r: 4, stroke: "var(--primary)", strokeWidth: 2, fill: "white" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
