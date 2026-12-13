"use client"

import { useState, useTransition, useCallback, useMemo } from "react"
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths } from "date-fns"
import { fr } from "date-fns/locale"
import {
  CalendarIcon,
  Loader2,
  TrendingUp,
  TrendingDown,
  ArrowUpCircle,
  ArrowDownCircle,
  Wallet,
  Banknote,
  Save,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Card,
  CardContent,
  CardDescription,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"

import { Bar, BarChart, Line, LineChart, PieChart, Pie, Cell, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

import {
  getPaymentsReportData,
  getCashFlowForecast,
  saveAccountBalance,
  type ReportPeriod,
  type PaymentsReportData,
  type PaymentsReportSummary,
  type ForecastDay,
} from "./actions"
import { BANK_FEES } from "./bank-fees"
import { toast } from "sonner"

const barConfig = {
  inflows: {
    label: "Entrées",
    color: "#10b981",
  },
  outflows: {
    label: "Sorties",
    color: "#ef4444",
  },
} satisfies ChartConfig

const PIE_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899"]

interface Props {
  initialReport: PaymentsReportData
  initialForecast: ForecastDay[]

  initialBalance: number
}

export function PaymentsReportClient({ initialReport, initialForecast, initialBalance }: Props) {
  const [activeTab, setActiveTab] = useState("report")

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <TabsList className="h-10 w-fit">
        <TabsTrigger value="report">Rapport Paiements</TabsTrigger>
        <TabsTrigger value="forecast">Prévision Trésorerie</TabsTrigger>
      </TabsList>

      <TabsContent value="report" className="space-y-8">
        <ReportTab initialData={initialReport} />
      </TabsContent>

      <TabsContent value="forecast" className="space-y-8">
        <ForecastTab initialForecast={initialForecast} initialBalance={initialBalance} />
      </TabsContent>
    </Tabs>
  )
}

function ReportTab({ initialData }: { initialData: PaymentsReportData }) {
  const [period, setPeriod] = useState<ReportPeriod>("monthly")
  const [date, setDate] = useState<Date>(new Date())
  const [isLoading, startTransition] = useTransition()

  const [data, setData] = useState(initialData.data)
  const [summary, setSummary] = useState(initialData.summary)
  const [methodBreakdown, setMethodBreakdown] = useState(initialData.methodBreakdown)

  const getDateRange = () => {
    let from = startOfMonth(date)
    let to = endOfMonth(date)
    if (period === "daily") {
      from = startOfMonth(date)
      to = endOfMonth(date)
    } else if (period === "monthly") {
      from = startOfYear(date)
      to = endOfYear(date)
    } else if (period === "yearly") {
      from = startOfYear(subMonths(date, 12 * 4))
      to = endOfYear(date)
    }
    return { from: from.toISOString(), to: to.toISOString() }
  }

  const fetchData = useCallback(() => {
    const range = getDateRange()
    startTransition(async () => {
      try {
        const result = await getPaymentsReportData(period, range.from, range.to)
        setData(result.data)
        setSummary(result.summary)
        setMethodBreakdown(result.methodBreakdown)
      } catch {
        toast.error("Erreur lors du chargement des données")
      }
    })
  }, [period, date])

  const fmt = (amount: number) =>
    new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(amount)

  const pieData = methodBreakdown.map((m) => ({
    name: m.method === "LCN" ? "LCN" : m.method.charAt(0).toUpperCase() + m.method.slice(1),
    value: m.amount,
  }))

  const methodLabels: Record<string, string> = {
    cash: "Espèces",
    card: "Carte",
    bank: "Virement",
    cheque: "Chèque",
    LCN: "LCN",
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as ReportPeriod)}>
            <div className="flex items-center gap-2 border rounded-lg p-1">
              {(["daily", "monthly", "yearly"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "px-3 py-1.5 text-sm rounded-md transition-colors",
                    period === p ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                  )}
                >
                  {p === "daily" ? "Journalier" : p === "monthly" ? "Mensuel" : "Annuel"}
                </button>
              ))}
            </div>
          </Tabs>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn("w-[240px] justify-start text-left font-normal", !date && "text-muted-foreground")}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date
                  ? period === "yearly"
                    ? format(date, "yyyy")
                    : format(date, "MMMM yyyy", { locale: fr })
                  : "Choisir une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon" onClick={fetchData} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Entrées</CardTitle>
            <ArrowUpCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{fmt(summary.totalInflows)}</div>
            <p className="text-xs text-muted-foreground">Paiements clients reçus</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sorties</CardTitle>
            <ArrowDownCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{fmt(summary.totalOutflows)}</div>
            <p className="text-xs text-muted-foreground">Paiements fournisseurs effectués</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net</CardTitle>
            {summary.net >= 0 ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", summary.net >= 0 ? "text-emerald-600" : "text-red-600")}>
              {fmt(summary.net)}
            </div>
            <p className="text-xs text-muted-foreground">Entrées - Sorties</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Évolution des Paiements</CardTitle>
            <CardDescription>Entrées vs Sorties par période</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[350px] w-full">
              <BarChart accessibilityLayer data={data}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="period"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  tickFormatter={(value) => {
                    const d = new Date(value)
                    if (period === "yearly") return format(d, "yyyy")
                    if (period === "monthly") return format(d, "MMM", { locale: fr })
                    return format(d, "dd")
                  }}
                />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} />
                <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="inflows" fill="var(--color-inflows)" radius={4} />
                <Bar dataKey="outflows" fill="var(--color-outflows)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Répartition par Méthode</CardTitle>
            <CardDescription>Volume total par mode de paiement</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={
                {
                  cash: { label: "Espèces", color: PIE_COLORS[0] },
                  card: { label: "Carte", color: PIE_COLORS[1] },
                  bank: { label: "Virement", color: PIE_COLORS[2] },
                  cheque: { label: "Chèque", color: PIE_COLORS[3] },
                  LCN: { label: "LCN", color: PIE_COLORS[4] },
                } satisfies ChartConfig
              }
              className="h-[350px] w-full"
            >
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  innerRadius={60}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
            <div className="mt-4 space-y-1.5">
              {methodBreakdown.map((m, idx) => (
                <div key={m.method} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span>{methodLabels[m.method] || m.method}</span>
                  </div>
                  <span className="font-medium">{fmt(m.amount)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détail des Paiements</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Période</TableHead>
                <TableHead className="text-right">Entrées</TableHead>
                <TableHead className="text-right">Sorties</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => (
                <TableRow key={row.period}>
                  <TableCell className="font-medium">
                    {(() => {
                      const d = new Date(row.period)
                      if (period === "yearly") return format(d, "yyyy")
                      if (period === "monthly") return format(d, "MMMM yyyy", { locale: fr })
                      return format(d, "dd MMM yyyy", { locale: fr })
                    })()}
                  </TableCell>
                  <TableCell className="text-right text-emerald-600">{fmt(row.inflows)}</TableCell>
                  <TableCell className="text-right text-red-600">{fmt(row.outflows)}</TableCell>
                  <TableCell className={cn("text-right font-bold", row.net >= 0 ? "text-emerald-600" : "text-red-600")}>
                    {fmt(row.net)}
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    Aucune donnée pour la période sélectionnée.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}

function ForecastTab({ initialForecast, initialBalance }: { initialForecast: ForecastDay[]; initialBalance: number }) {
  const [balanceInput, setBalanceInput] = useState(String(initialBalance))
  const [savedBalance, setSavedBalance] = useState(initialBalance)
  const [forecast, setForecast] = useState(initialForecast)
  const [isSaving, startSaveTransition] = useTransition()
  const [isRefreshing, startRefreshTransition] = useTransition()

  const handleSave = () => {
    const val = Number.parseFloat(balanceInput)
    if (isNaN(val) || val < 0) {
      toast.error("Veuillez entrer un solde valide")
      return
    }
    startSaveTransition(async () => {
      try {
        await saveAccountBalance(val)
        setSavedBalance(val)
        const newForecast = await getCashFlowForecast()
        setForecast(newForecast)
        toast.success("Solde enregistré")
      } catch {
        toast.error("Erreur lors de l'enregistrement")
      }
    })
  }

  const handleRefresh = () => {
    startRefreshTransition(async () => {
      try {
        const newForecast = await getCashFlowForecast()
        setForecast(newForecast)
        toast.success("Prévision mise à jour")
      } catch {
        toast.error("Erreur lors de la mise à jour")
      }
    })
  }

  const fmt = (amount: number) =>
    new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(amount)

  const balanceChartConfig = {
    balance: {
      label: "Solde prévu",
      color: "#3b82f6",
    },
  } satisfies ChartConfig

  const chartData = forecast.map((d) => ({
    label: d.dateLabel,
    balance: Math.round(d.balance * 100) / 100,
  }))

  const monthlyData = useMemo(() => {
    const map = new Map<string, { label: string; inflows: number; outflows: number; fees: number; balance: number }>()
    for (const d of forecast) {
      const key = d.date.slice(0, 7)
      const existing = map.get(key)
      if (existing) {
        existing.inflows += d.inflows
        existing.outflows += d.outflows
        existing.fees += d.fees
        existing.balance = d.balance
      } else {
        const dt = new Date(d.date + "T00:00:00")
        map.set(key, {
          label: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(dt),
          inflows: d.inflows,
          outflows: d.outflows,
          fees: d.fees,
          balance: d.balance,
        })
      }
    }
    return Array.from(map.values())
  }, [forecast])

  const minBalance = Math.min(...forecast.map((d) => d.balance), 0)
  const yMin = minBalance < 0 ? minBalance * 1.1 : 0

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Solde Compte Bancaire
          </CardTitle>
          <CardDescription>
            Saisissez le solde réel actuel de votre compte bancaire pour calculer la prévision.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Solde actuel (MAD)</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                className="w-64"
                placeholder="0.00"
              />
            </div>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Enregistrer
            </Button>
            <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
              {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <TrendingUp className="h-4 w-4 mr-2" />}
              Actualiser
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5" />
            Évolution du Solde - 5 Mois
          </CardTitle>
          <CardDescription>
            Projection basée sur les factures impayées (échéances) et les frais bancaires (chèques/LCN en attente).
          </CardDescription>
        </CardHeader>
        <CardContent>
            <ChartContainer config={balanceChartConfig} className="h-[350px] w-full">
              <LineChart accessibilityLayer data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  interval={Math.max(1, Math.floor(chartData.length / 10))}
                  tickFormatter={(value, index) => {
                    const day = forecast[index]
                    return day ? new Date(day.date).getDate() === 1 ? day.dateLabel : "" : value
                  }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                  domain={[yMin, "auto"]}
                />
                <ChartTooltip
                  content={<ChartTooltipContent formatter={(value: any) => fmt(Number(value))} />}
                  labelFormatter={(label, payload) => {
                    if (payload?.[0]?.payload) {
                      const idx = chartData.indexOf(payload[0].payload)
                      const day = forecast[idx]
                      if (day) {
                        const d = new Date(day.date + "T00:00:00")
                        return new Intl.DateTimeFormat("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }).format(d)
                      }
                    }
                    return label
                  }}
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

      <Card>
        <CardHeader>
          <CardTitle>Détail Mensuel</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mois</TableHead>
                <TableHead className="text-right">Entrées prévues</TableHead>
                <TableHead className="text-right">Sorties prévues</TableHead>
                <TableHead className="text-right">Frais bancaires</TableHead>
                <TableHead className="text-right">Solde fin de mois</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyData.map((m) => (
                <TableRow key={m.label}>
                  <TableCell className="font-medium capitalize">{m.label}</TableCell>
                  <TableCell className="text-right text-emerald-600">{fmt(m.inflows)}</TableCell>
                  <TableCell className="text-right text-red-600">{fmt(m.outflows)}</TableCell>
                  <TableCell className="text-right text-orange-600">{fmt(m.fees)}</TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-bold",
                      m.balance >= 0 ? "text-emerald-600" : "text-red-600",
                    )}
                  >
                    {fmt(m.balance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Separator className="my-4" />
          <div className="text-sm text-muted-foreground space-y-1">
            <p>
              <strong>Frais chèques :</strong> {BANK_FEES.cheque.deposit} MAD/dépôt &middot;{" "}
              {BANK_FEES.cheque.immediateCredit} MAD/encaissement immédiat
            </p>
            <p>
              <strong>Frais LCN :</strong> {BANK_FEES.lcn.unit} MAD/unité + {BANK_FEES.lcn.stampDuty} MAD timbre fiscal
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
