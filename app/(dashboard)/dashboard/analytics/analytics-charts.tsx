"use client"

import {
	BarChart,
	Bar,
	LineChart,
	Line,
	ReferenceLine,
	Cell,
	PieChart,
	Pie,
	XAxis,
	YAxis,
	CartesianGrid,
	LabelList,
} from "recharts"

import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
	ChartLegend,
	ChartLegendContent,
	type ChartConfig,
} from "@/components/ui/chart"
import { formatCurrency } from "@/lib/utils"

type SalesPoint = { month: string; revenue: number }
type InvoicePoint = { month: string; invoiceCount: number }
type ExpensePoint = { month: string; expenses: number }

const compact = (value: number) =>
	new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(
		Number.isInteger(value) ? value : Math.round(value),
	)

const axisTick = { fontSize: 12, fill: "var(--muted-foreground)" }

// Trend, one measure per chart (never a dual y-axis): revenue above,
// invoice count below, sharing the same month axis.
const revenueConfig = {
	revenue: { label: "Chiffre d'affaires (DH)", color: "var(--chart-1)" },
} satisfies ChartConfig

const invoicesConfig = {
	invoiceCount: { label: "Factures", color: "var(--chart-3)" },
} satisfies ChartConfig

export function SalesTrendChart({ data }: { data: Array<SalesPoint & InvoicePoint> }) {
	return (
		<div className="flex flex-col">
			<ChartContainer config={revenueConfig} className="h-[190px] w-full">
				<LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
					<CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
					<XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} hide />
					<YAxis
						tick={axisTick}
						tickLine={false}
						axisLine={false}
						width={56}
						tickFormatter={(value: number) => compact(value)}
					/>
					<ChartTooltip
						cursor={{ stroke: "var(--border)", strokeDasharray: "3 3" }}
						content={<ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />}
					/>
					<Line
						type="monotone"
						dataKey="revenue"
						stroke="var(--color-revenue)"
						strokeWidth={2}
						dot={false}
						activeDot={{ r: 4 }}
						isAnimationActive={false}
					/>
				</LineChart>
			</ChartContainer>
			<ChartContainer config={invoicesConfig} className="h-[110px] w-full">
				<BarChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
					<CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
					<XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} />
					<YAxis tick={axisTick} tickLine={false} axisLine={false} width={56} allowDecimals={false} />
					<ChartTooltip
						content={<ChartTooltipContent formatter={(value) => Number(value).toLocaleString("fr-FR")} />}
					/>
					<Bar dataKey="invoiceCount" fill="var(--color-invoiceCount)" radius={[4, 4, 0, 0]} barSize={20} isAnimationActive={false} />
				</BarChart>
			</ChartContainer>
		</div>
	)
}

// Revenus vs dépenses, one shared axis, validated pair (teal/purple).
const revExpConfig = {
	revenue: { label: "Revenus (encaissé TTC)", color: "var(--chart-3)" },
	expenses: { label: "Dépenses d'achat (TTC)", color: "var(--chart-4)" },
} satisfies ChartConfig

export function RevenueVsExpensesChart({
	sales,
	expenses,
}: {
	sales: SalesPoint[]
	expenses: ExpensePoint[]
}) {
	const merged = (() => {
		const byMonth = new Map<string, { month: string; revenue: number; expenses: number }>()
		for (const s of sales) {
			byMonth.set(s.month, { month: s.month, revenue: s.revenue, expenses: 0 })
		}
		for (const e of expenses) {
			const existing = byMonth.get(e.month)
			if (existing) existing.expenses = e.expenses
			else byMonth.set(e.month, { month: e.month, revenue: 0, expenses: e.expenses })
		}
		return Array.from(byMonth.values())
	})()

	return (
		<ChartContainer config={revExpConfig} className="h-[300px] w-full">
			<BarChart data={merged} barGap={2} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
				<CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
				<XAxis
					dataKey="month"
					tick={axisTick}
					tickLine={false}
					axisLine={false}
					tickMargin={8}
				/>
				<YAxis
					tick={axisTick}
					tickLine={false}
					axisLine={false}
					width={56}
					tickFormatter={(value: number) => compact(value)}
				/>
				<ChartTooltip
					content={<ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />}
				/>
				<ChartLegend content={<ChartLegendContent />} />
				<Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} barSize={24} isAnimationActive={false} />
				<Bar dataKey="expenses" fill="var(--color-expenses)" radius={[4, 4, 0, 0]} barSize={24} isAnimationActive={false} />
			</BarChart>
		</ChartContainer>
	)
}

const methodLabels: Record<string, string> = {
	cash: "Espèces",
	card: "Carte",
	bank: "Virement",
	cheque: "Chèque",
	LCN: "LCN",
}

const methodsConfig = {
	amount: { label: "Encaissé", color: "var(--chart-1)" },
} satisfies ChartConfig

export function PaymentMethodsChart({
	data,
}: {
	data: Array<{ method: string; amount: number; count: number }>
}) {
	const rows = data.map((d) => ({
		method: methodLabels[d.method] || d.method,
		amount: d.amount,
		count: d.count,
	}))

	return (
		<ChartContainer config={methodsConfig} className="h-[220px] w-full">
			<BarChart data={rows} layout="vertical" margin={{ top: 4, right: 32, bottom: 0, left: 8 }}>
				<CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--border)" />
				<XAxis type="number" hide />
				<YAxis
					type="category"
					dataKey="method"
					tick={axisTick}
					tickLine={false}
					axisLine={false}
					width={72}
				/>
				<ChartTooltip
					content={
						<ChartTooltipContent
							formatter={(value, _name, item) => {
								const count = (item?.payload as { count?: number })?.count ?? ""
								return `${formatCurrency(Number(value))} (${count} paiement${count === 1 ? "" : "s"})`
							}}
						/>
					}
				/>
				<Bar dataKey="amount" fill="var(--color-amount)" radius={[0, 4, 4, 0]} barSize={22} isAnimationActive={false}>
					<LabelList
						dataKey="amount"
						position="right"
						offset={8}
						formatter={(value: number) => compact(value)}
						className="fill-muted-foreground"
						fontSize={11}
					/>
				</Bar>
			</BarChart>
		</ChartContainer>
	)
}

const balanceConfig = {
	balance: { label: "Solde prévu", color: "var(--chart-1)" },
} satisfies ChartConfig

export function CashBalanceChart({
	data,
}: {
	data: Array<{ monthShort: string; balance: number }>
}) {
	return (
		<ChartContainer config={balanceConfig} className="h-[260px] w-full">
			<LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
				<CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
				<XAxis
					dataKey="monthShort"
					tick={axisTick}
					tickLine={false}
					axisLine={false}
					tickMargin={8}
				/>
				<YAxis
					tick={axisTick}
					tickLine={false}
					axisLine={false}
					width={56}
					tickFormatter={(value: number) => compact(value)}
					domain={[Math.min(0, ...data.map((d) => d.balance)), "auto"]}
				/>
				<ChartTooltip
					content={<ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />}
				/>
				<ReferenceLine y={0} stroke="var(--border)" />
				<Line
					type="monotone"
					dataKey="balance"
					stroke="var(--color-balance)"
					strokeWidth={2}
					dot={false}
					activeDot={{ r: 4 }}
					isAnimationActive={false}
				/>
			</LineChart>
		</ChartContainer>
	)
}

const warehousesConfig = {
	value: { label: "Valeur du stock", color: "var(--chart-1)" },
} satisfies ChartConfig

export function StockByWarehouseChart({
	data,
}: {
	data: Array<{ warehouse_name: string; value: number; productCount: number }>
}) {
	return (
		<ChartContainer config={warehousesConfig} className="h-[210px] w-full">
			<BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, bottom: 0, left: 8 }}>
				<CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--border)" />
				<XAxis type="number" hide />
				<YAxis
					type="category"
					dataKey="warehouse_name"
					tick={axisTick}
					tickLine={false}
					axisLine={false}
					width={96}
				/>
				<ChartTooltip
					content={
						<ChartTooltipContent
							formatter={(value, _name, item) => {
								const count = (item?.payload as { productCount?: number })?.productCount ?? ""
								return `${formatCurrency(Number(value))} (${count} produit${count === 1 ? "" : "s"})`
							}}
						/>
					}
				/>
				<Bar dataKey="value" fill="var(--color-value)" radius={[0, 4, 4, 0]} barSize={22} isAnimationActive={false}>
					<LabelList
						dataKey="value"
						position="right"
						offset={8}
						formatter={(value: number) => compact(value)}
						className="fill-muted-foreground"
						fontSize={11}
					/>
				</Bar>
			</BarChart>
		</ChartContainer>
	)
}

const inventoryConfig = {
	instock: { label: "En stock", color: "var(--chart-5)" },
	lowstock: { label: "Stock faible", color: "var(--chart-2)" },
	outstock: { label: "Rupture", color: "var(--destructive)" },
} satisfies ChartConfig

const RADIAN = Math.PI / 180

// Positioned direct label — a label fn must return a positioned <text>;
// a bare string is dropped by the SVG renderer (unlike an HTML chart).
const renderSliceLabel = ({
	cx,
	cy,
	midAngle,
	innerRadius,
	outerRadius,
	payload,
}: {
	cx: number
	cy: number
	midAngle: number
	innerRadius: number
	outerRadius: number
	payload: { name: string; value: number }
}) => {
	// Only nonzero slices get a label.
	if (!payload.value) return null
	const x = cx + (outerRadius + 16) * Math.cos(-midAngle * RADIAN)
	const y = cy + (outerRadius + 16) * Math.sin(-midAngle * RADIAN)
	return (
		<text
			x={x}
			y={y}
			fontSize={12}
			fill="var(--muted-foreground)"
			textAnchor={x > cx ? "start" : "end"}
			dominantBaseline="central"
		>
			{payload.name} : {payload.value}
		</text>
	)
}

export function InventoryHealthChart({
	metrics,
}: {
	metrics: {
		totalProducts: number
		lowStockCount: number
		outOfStockCount: number
	}
}) {
	const inStock = Math.max(metrics.totalProducts - metrics.lowStockCount - metrics.outOfStockCount, 0)
	const data = [
		{ name: "En stock", key: "instock", value: inStock },
		{ name: "Stock faible", key: "lowstock", value: metrics.lowStockCount },
		{ name: "Rupture", key: "outstock", value: metrics.outOfStockCount },
	]
	return (
		<ChartContainer config={inventoryConfig} className="h-[250px] w-full">
			<PieChart>
				<ChartTooltip
					content={<ChartTooltipContent hideLabel formatter={(value) => `${value}`} />}
				/>
				<Pie
					data={data}
					cx="50%"
					cy="50%"
					outerRadius={70}
					dataKey="value"
					isAnimationActive={false}
					labelLine={false}
					label={renderSliceLabel}
				>
					{data.map((entry) => (
						<Cell key={entry.key} fill={`var(--color-${entry.key})`} />
					))}
				</Pie>
			</PieChart>
		</ChartContainer>
	)
}
