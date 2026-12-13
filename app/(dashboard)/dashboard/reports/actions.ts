"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export type ReportPeriod = "daily" | "monthly" | "yearly"

export interface ReportDataPoint {
    date: string
    revenue: number
    expenses: number
    profit: number
}

export interface ReportSummary {
    totalRevenue: number
    totalExpenses: number
    netProfit: number
    margin: number
}

export async function getReportData(
    period: ReportPeriod,
    dateRange: { from: string; to: string }
) {
    const session = await getSession()
    if (!session) {
        throw new Error("Unauthorized")
    }

    // Define date truncation and format based on period
    let truncType = "day"
    let dateFormat = "YYYY-MM-DD"

    if (period === "monthly") {
        truncType = "month"
        dateFormat = "YYYY-MM"
    } else if (period === "yearly") {
        truncType = "year"
        dateFormat = "YYYY"
    }

    try {
        // 1. Get Revenue (Sales Invoices)
        const salesData = await query<{ date_group: string; total: number }>(
            `
      SELECT 
        to_char(date_trunc($1, date::date), $2) as date_group,
        SUM(total_ht) as total
      FROM sales_invoices
      WHERE date >= $3 AND date <= $4
      AND status != 'draft'
      GROUP BY 1
      ORDER BY 1 ASC
      `,
            [truncType, dateFormat, dateRange.from, dateRange.to]
        )

        // 2. Get Expenses (Purchase Invoices)
        const purchaseData = await query<{ date_group: string; total: number }>(
            `
      SELECT 
        to_char(date_trunc($1, date::date), $2) as date_group,
        SUM(total_ht) as total
      FROM purchase_invoices
      WHERE date >= $3 AND date <= $4
      AND status != 'draft'
      GROUP BY 1
      ORDER BY 1 ASC
      `,
            [truncType, dateFormat, dateRange.from, dateRange.to]
        )

        // 3. Merge Data
        const dataMap = new Map<string, ReportDataPoint>()

        // Helper to init map entry
        const getOrInit = (key: string) => {
            if (!dataMap.has(key)) {
                dataMap.set(key, { date: key, revenue: 0, expenses: 0, profit: 0 })
            }
            return dataMap.get(key)!
        }

        salesData.forEach((row) => {
            const entry = getOrInit(row.date_group)
            entry.revenue = Number(row.total) || 0
        })

        purchaseData.forEach((row) => {
            const entry = getOrInit(row.date_group)
            entry.expenses = Number(row.total) || 0
        })

        // Calculate profit and format as array
        const chartData = Array.from(dataMap.values())
            .map((item) => ({
                ...item,
                profit: item.revenue - item.expenses,
            }))
            .sort((a, b) => a.date.localeCompare(b.date))

        // Calculate Summary
        const summary = chartData.reduce(
            (acc, item) => ({
                totalRevenue: acc.totalRevenue + item.revenue,
                totalExpenses: acc.totalExpenses + item.expenses,
                netProfit: acc.netProfit + item.profit,
                margin: 0,
            }),
            { totalRevenue: 0, totalExpenses: 0, netProfit: 0, margin: 0 }
        )

        if (summary.totalRevenue > 0) {
            summary.margin = (summary.netProfit / summary.totalRevenue) * 100
        }

        return { data: chartData, summary }
    } catch (error) {
        console.error("Error fetching report data:", error)
        throw new Error("Failed to fetch report data")
    }
}
