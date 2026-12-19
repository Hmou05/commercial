"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { BANK_FEES } from "./bank-fees"

export type ReportPeriod = "daily" | "monthly" | "yearly"

export interface PaymentsReportRow {
  period: string
  inflows: number
  outflows: number
  net: number
}

export interface PaymentsReportSummary {
  totalInflows: number
  totalOutflows: number
  net: number
}

export interface MethodBreakdown {
  method: string
  amount: number
  count: number
  // Split per direction (analytics uses the inflow side only); the
  // payments-report pie keeps reading `amount`/`count` (both directions).
  inflowAmount: number
  outflowAmount: number
  inflowCount: number
  outflowCount: number
}

export interface PaymentsReportData {
  data: PaymentsReportRow[]
  summary: PaymentsReportSummary
  methodBreakdown: MethodBreakdown[]
}

export interface ForecastDay {
  date: string
  dateLabel: string
  monthLabel: string
  inflows: number
  outflows: number
  fees: number
  balance: number
}

export interface ForecastMonth {
  month: string
  monthLabel: string
  monthShort: string
  inflows: number
  outflows: number
  fees: number
  balance: number
}

export async function getPaymentsReportData(
  period: ReportPeriod,
  from: string,
  to: string,
): Promise<PaymentsReportData> {
  const truncBy = period === "yearly" ? "year" : period === "monthly" ? "month" : "day"

  const rows = await query<any>(
    `
    SELECT
      DATE_TRUNC($1::text, cp.created_at) as period,
      'inflow' as direction,
      cp.method::text as method,
      SUM(cp.amount) as amount,
      COUNT(*) as cnt
    FROM customer_payments cp
    WHERE cp.created_at >= $2::timestamp AND cp.created_at <= $3::timestamp
    GROUP BY DATE_TRUNC($1::text, cp.created_at), cp.method

    UNION ALL

    SELECT
      DATE_TRUNC($1::text, sp.created_at) as period,
      'outflow' as direction,
      sp.method::text as method,
      SUM(sp.amount) as amount,
      COUNT(*) as cnt
    FROM supplier_payments sp
    WHERE sp.created_at >= $2::timestamp AND sp.created_at <= $3::timestamp
    GROUP BY DATE_TRUNC($1::text, sp.created_at), sp.method

    ORDER BY period
  `,
    [truncBy, from, to],
  )

  const periodMap = new Map<string, { inflows: number; outflows: number }>()
  const methodMap = new Map<string, {
    amount: number
    count: number
    inflowAmount: number
    outflowAmount: number
    inflowCount: number
    outflowCount: number
  }>()

  for (const row of rows) {
    const key = row.period instanceof Date ? row.period.toISOString() : String(row.period)
    if (!periodMap.has(key)) {
      periodMap.set(key, { inflows: 0, outflows: 0 })
    }
    const entry = periodMap.get(key)!
    const amt = Number(row.amount) || 0

    if (row.direction === "inflow") {
      entry.inflows += amt
    } else {
      entry.outflows += amt
    }

    const method = row.method || "unknown"
    if (!methodMap.has(method)) {
      methodMap.set(method, {
        amount: 0,
        count: 0,
        inflowAmount: 0,
        outflowAmount: 0,
        inflowCount: 0,
        outflowCount: 0,
      })
    }
    const m = methodMap.get(method)!
    const cnt = Number(row.cnt) || 0
    m.amount += amt
    m.count += cnt
    if (row.direction === "inflow") {
      m.inflowAmount += amt
      m.inflowCount += cnt
    } else {
      m.outflowAmount += amt
      m.outflowCount += cnt
    }
  }

  let totalInflows = 0
  let totalOutflows = 0
  const data: PaymentsReportRow[] = []

  for (const [period, vals] of periodMap.entries()) {
    totalInflows += vals.inflows
    totalOutflows += vals.outflows
    data.push({
      period,
      inflows: vals.inflows,
      outflows: vals.outflows,
      net: vals.inflows - vals.outflows,
    })
  }

  const methodBreakdown: MethodBreakdown[] = Array.from(methodMap.entries()).map(([method, vals]) => ({
    method,
    amount: vals.amount,
    count: vals.count,
    inflowAmount: vals.inflowAmount,
    outflowAmount: vals.outflowAmount,
    inflowCount: vals.inflowCount,
    outflowCount: vals.outflowCount,
  }))

  return {
    data,
    summary: {
      totalInflows,
      totalOutflows,
      net: totalInflows - totalOutflows,
    },
    methodBreakdown,
  }
}

export async function getCashFlowForecast(): Promise<ForecastDay[]> {
  const session = await getSession()
  if (!session) throw new Error("Not authenticated")

  const settings = await queryOne<any>(
    `SELECT settings FROM settings WHERE user_id = $1 AND category = 'cash_flow_forecast'`,
    [session.id],
  )
  const startingBalance = settings ? Number(settings.settings?.account_balance || 0) : 0

  const today = new Date()
  const todayStr = today.toISOString().slice(0, 10)
  const horizonEnd = new Date(today.getFullYear(), today.getMonth() + 5, 0)
  const horizonEndStr = horizonEnd.toISOString().slice(0, 10)

  // Daily inflows (sales invoices due)
  const inflows = await query<any>(
    `
    SELECT
      CASE WHEN si.due_date < $2::date THEN $2::date ELSE si.due_date END as day,
      SUM(si.total_ttc - si.amount_paid) as amount
    FROM sales_invoices si
    WHERE si.status IN ('unpaid', 'partial', 'overdue')
      AND si.due_date IS NOT NULL
      AND si.due_date <= $1::date
    GROUP BY
      CASE WHEN si.due_date < $2::date THEN $2::date ELSE si.due_date END
    ORDER BY day
  `,
    [horizonEndStr, todayStr],
  )

  // Daily outflows (purchase invoices due)
  const outflows = await query<any>(
    `
    SELECT
      CASE WHEN pi.due_date < $2::date THEN $2::date ELSE pi.due_date END as day,
      SUM(pi.total_ttc - pi.amount_paid) as amount
    FROM purchase_invoices pi
    WHERE pi.status IN ('unpaid', 'partial', 'overdue')
      AND pi.due_date IS NOT NULL
      AND pi.due_date <= $1::date
    GROUP BY
      CASE WHEN pi.due_date < $2::date THEN $2::date ELSE pi.due_date END
    ORDER BY day
  `,
    [horizonEndStr, todayStr],
  )

  // Daily fees (cheque/LCN claiming dates)
  const chequeFee = BANK_FEES.cheque.deposit
  const lcnFee = BANK_FEES.lcn.unit + BANK_FEES.lcn.stampDuty

  const fees = await query<any>(
    `
    SELECT day, SUM(fee) as amount FROM (
      SELECT
        CASE WHEN cp.claiming_date < $2::date THEN $2::date ELSE cp.claiming_date END as day,
        COUNT(*)::numeric * $3 as fee
      FROM customer_payments cp
      WHERE cp.method = 'cheque' AND cp.cheque_status = 'unclaimed' AND cp.claiming_date IS NOT NULL
        AND cp.claiming_date <= $1::date
      GROUP BY
        CASE WHEN cp.claiming_date < $2::date THEN $2::date ELSE cp.claiming_date END
      UNION ALL
      SELECT
        CASE WHEN sp.claiming_date < $2::date THEN $2::date ELSE sp.claiming_date END as day,
        COUNT(*)::numeric * $3 as fee
      FROM supplier_payments sp
      WHERE sp.method = 'cheque' AND sp.cheque_status = 'unclaimed' AND sp.claiming_date IS NOT NULL
        AND sp.claiming_date <= $1::date
      GROUP BY
        CASE WHEN sp.claiming_date < $2::date THEN $2::date ELSE sp.claiming_date END
      UNION ALL
      SELECT
        CASE WHEN cp.claiming_date < $2::date THEN $2::date ELSE cp.claiming_date END as day,
        COUNT(*)::numeric * $4 as fee
      FROM customer_payments cp
      WHERE cp.method = 'LCN' AND cp.cheque_status = 'unclaimed' AND cp.claiming_date IS NOT NULL
        AND cp.claiming_date <= $1::date
      GROUP BY
        CASE WHEN cp.claiming_date < $2::date THEN $2::date ELSE cp.claiming_date END
      UNION ALL
      SELECT
        CASE WHEN sp.claiming_date < $2::date THEN $2::date ELSE sp.claiming_date END as day,
        COUNT(*)::numeric * $4 as fee
      FROM supplier_payments sp
      WHERE sp.method = 'LCN' AND sp.cheque_status = 'unclaimed' AND sp.claiming_date IS NOT NULL
        AND sp.claiming_date <= $1::date
      GROUP BY
        CASE WHEN sp.claiming_date < $2::date THEN $2::date ELSE sp.claiming_date END
    ) subq
    GROUP BY day
    ORDER BY day
  `,
    [horizonEndStr, todayStr, chequeFee, lcnFee],
  )

  // Build daily lookup maps
  const inflowMap = new Map<string, number>()
  for (const row of inflows) {
    const d = row.day instanceof Date ? row.day.toISOString().slice(0, 10) : String(row.day).slice(0, 10)
    inflowMap.set(d, Number(row.amount) || 0)
  }
  const outflowMap = new Map<string, number>()
  for (const row of outflows) {
    const d = row.day instanceof Date ? row.day.toISOString().slice(0, 10) : String(row.day).slice(0, 10)
    outflowMap.set(d, Number(row.amount) || 0)
  }
  const feeMap = new Map<string, number>()
  for (const row of fees) {
    const d = row.day instanceof Date ? row.day.toISOString().slice(0, 10) : String(row.day).slice(0, 10)
    feeMap.set(d, Number(row.amount) || 0)
  }

  // Generate daily data from today to horizon end
  const days: ForecastDay[] = []
  let balance = startingBalance
  const dateLabelFormatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" })
  const monthLabelFormatter = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" })
  const current = new Date(today)

  while (current <= horizonEnd) {
    const dateStr = current.toISOString().slice(0, 10)
    const dayInflows = inflowMap.get(dateStr) || 0
    const dayOutflows = outflowMap.get(dateStr) || 0
    const dayFees = feeMap.get(dateStr) || 0

    balance = balance + dayInflows - dayOutflows - dayFees

    days.push({
      date: dateStr,
      dateLabel: dateLabelFormatter.format(current),
      monthLabel: monthLabelFormatter.format(current),
      inflows: dayInflows,
      outflows: dayOutflows,
      fees: dayFees,
      balance: Math.round(balance * 100) / 100,
    })

    current.setDate(current.getDate() + 1)
  }

  return days
}

export async function aggregateMonthly(forecast: ForecastDay[]): Promise<ForecastMonth[]> {
  const monthMap = new Map<string, ForecastMonth>()
  for (const day of forecast) {
    const monthKey = day.date.slice(0, 7)
    if (!monthMap.has(monthKey)) {
      const monthDate = new Date(day.date + "T00:00:00")
      monthMap.set(monthKey, {
        month: monthKey,
        monthLabel: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(monthDate),
        monthShort: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(monthDate),
        inflows: 0,
        outflows: 0,
        fees: 0,
        balance: 0,
      })
    }
    const m = monthMap.get(monthKey)!
    m.inflows += day.inflows
    m.outflows += day.outflows
    m.fees += day.fees
    m.balance = day.balance // last day's balance wins
  }
  return Array.from(monthMap.values())
}

export async function saveAccountBalance(balance: number): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error("Not authenticated")

  await query(
    `INSERT INTO settings (user_id, category, settings, updated_at)
     VALUES ($1, 'cash_flow_forecast', $2::jsonb, NOW())
     ON CONFLICT (user_id, category)
     DO UPDATE SET settings = $2::jsonb, updated_at = NOW()`,
    [session.id, JSON.stringify({ account_balance: balance })],
  )
}

export async function getAccountBalance(): Promise<number> {
  const session = await getSession()
  if (!session) return 0

  const settings = await queryOne<any>(
    `SELECT settings FROM settings WHERE user_id = $1 AND category = 'cash_flow_forecast'`,
    [session.id],
  )

  return settings ? Number(settings.settings?.account_balance || 0) : 0
}
