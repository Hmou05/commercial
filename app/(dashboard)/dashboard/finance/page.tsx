import { query } from "@/lib/db"
import { requirePermission } from "@/lib/auth"
import { FinanceOverview } from "./finance-overview"
import { format, differenceInDays } from "date-fns"
import PageHeader from "@/components/layout/PageHeader"
import { getCashFlowForecast, getAccountBalance } from "../finance/payments-report/actions"

async function getFinanceData() {
    const data = await query<any>(`
    SELECT 
      SUM(total_ttc) as total_sales,
      SUM(amount_paid) as total_paid,
      SUM(CASE WHEN status IN ('unpaid', 'partial') AND due_date < NOW() THEN total_ttc - amount_paid ELSE 0 END) as total_overdue,
      SUM(total_ttc - amount_paid) as total_outstanding
    FROM sales_invoices
  `)

    const agingInvoices = await query<any>(`
    SELECT id, total_ttc, amount_paid, due_date, date
    FROM sales_invoices
    WHERE status IN ('unpaid', 'partial')
  `)

    const stats = {
        totalSales: Number(data[0].total_sales || 0),
        totalPaid: Number(data[0].total_paid || 0),
        totalOutstanding: Number(data[0].total_outstanding || 0),
        totalOverdue: Number(data[0].total_overdue || 0),
        collectionRate: data[0].total_sales > 0 ? (Number(data[0].total_paid) / Number(data[0].total_sales)) * 100 : 0
    }

    // Calculate Aging (0-30, 31-60, 61-90, 90+)
    const agingData = [
        { period: "Current (0-30 days)", amount: 0, count: 0, color: "bg-blue-500" },
        { period: "Overdue (31-60 days)", amount: 0, count: 0, color: "bg-yellow-500" },
        { period: "Late (61-90 days)", amount: 0, count: 0, color: "bg-orange-500" },
        { period: "Critical (90+ days)", amount: 0, count: 0, color: "bg-destructive" }
    ]

    const today = new Date()

    agingInvoices.forEach((inv: any) => {
        const days = differenceInDays(today, new Date(inv.date))
        const balance = Number(inv.total_ttc) - Number(inv.amount_paid)

        if (days <= 30) {
            agingData[0].amount += balance
            agingData[0].count++
        } else if (days <= 60) {
            agingData[1].amount += balance
            agingData[1].count++
        } else if (days <= 90) {
            agingData[2].amount += balance
            agingData[2].count++
        } else {
            agingData[3].amount += balance
            agingData[3].count++
        }
    })

    return { stats, agingData }
}

export default async function FinancePage() {
    const session = await requirePermission("manage_payments")
    const { stats, agingData } = await getFinanceData()
    const [forecast, accountBalance] = await Promise.all([
        getCashFlowForecast(),
        getAccountBalance(),
    ])

    return (
        <div className="space-y-6">
            <PageHeader title="Financial Overview" description="Get insights into your financial health and performance." />

            <FinanceOverview stats={stats} agingData={agingData} forecast={forecast} accountBalance={accountBalance} />
        </div>
    )
}
