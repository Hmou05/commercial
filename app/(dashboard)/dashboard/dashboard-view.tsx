"use client"

import PageHeader from "@/components/layout/PageHeader"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Plus, FileText, Truck, FileSignature } from "lucide-react"
import { DashboardMetrics } from "./dashboard-metrics"
import { SalesTrendChart } from "./sales-trend-chart"
import { QuickStats } from "./quick-stats"
import { RecentDocuments } from "./recent-documents"
import { LowStockList } from "./low-stock-list"
import { useDensity } from "./density"
import type { LatestDeliveryNote, LatestInvoice, LatestQuote, LowStockProduct } from "./queries"

interface TodayStats {
  todayRevenue: number
  overdueCount: number
  pendingCount: number
  monthRevenue: number
}

interface DashboardMetricsData {
  totalRevenue: number
  pendingInvoices: number
  totalCustomers: number
  totalProducts: number
  outstandingBalance: number
}

interface SalesTrendPoint {
  month: string
  revenue: number
  invoiceCount: number
}

interface DashboardViewProps {
  userName: string
  metrics: DashboardMetricsData
  salesTrend: SalesTrendPoint[]
  todayStats: TodayStats
  invoices: LatestInvoice[]
  deliveryNotes: LatestDeliveryNote[]
  quotes: LatestQuote[]
  lowStock: LowStockProduct[]
}

export function DashboardView({
  userName,
  metrics,
  salesTrend,
  todayStats,
  invoices,
  deliveryNotes,
  quotes,
  lowStock,
}: DashboardViewProps) {
  const { density } = useDensity()
  const compact = density === "compact"

  return (
    <div className={compact ? "space-y-3 pb-10" : "space-y-6 pb-20"}>
      <div
        className={`flex flex-col sm:flex-row justify-between items-start sm:items-end ${
          compact ? "gap-3 mb-2" : "gap-6 mb-8"
        }`}
      >
        <PageHeader
          title="Tableau de Bord"
          description={`Bon retour, ${userName}.`}
        />
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className={
                  compact
                    ? "h-8 px-3 rounded-lg bg-primary text-primary-foreground font-semibold text-xs shadow-sm flex items-center gap-2"
                    : "h-10 px-5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm shadow-sm transition-all flex items-center gap-2"
                }
              >
                <Plus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
                Nouveau Document
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-lg p-1.5 min-w-[200px]">
              <DropdownMenuItem asChild>
                <Link href="/dashboard/sales/invoices/new" className="flex items-center gap-3 cursor-pointer">
                  <FileText className="h-4 w-4 text-primary" />
                  <span>Nouvelle Facture</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/sales/delivery-notes/new" className="flex items-center gap-3 cursor-pointer">
                  <Truck className="h-4 w-4 text-primary" />
                  <span>Bon de Livraison</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/sales/quotes/new" className="flex items-center gap-3 cursor-pointer">
                  <FileSignature className="h-4 w-4 text-primary" />
                  <span>Nouveau Devis</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className={compact ? "space-y-3" : "space-y-6"}>
        <DashboardMetrics metrics={metrics} />

        <div className={`grid lg:grid-cols-3 ${compact ? "gap-3" : "gap-6"}`}>
          <div className="lg:col-span-2">
            <SalesTrendChart data={salesTrend} />
          </div>
          <div>
            <QuickStats
              todayRevenue={todayStats.todayRevenue}
              overdueCount={todayStats.overdueCount}
              pendingCount={todayStats.pendingCount}
              monthRevenue={todayStats.monthRevenue}
            />
          </div>
        </div>

        <RecentDocuments invoices={invoices} deliveryNotes={deliveryNotes} quotes={quotes} />

        <div className={`grid lg:grid-cols-2 ${compact ? "gap-3" : "gap-6"}`}>
          <LowStockList products={lowStock} />
          <div
            className={`bg-card border border-border shadow-sm rounded-lg flex flex-col items-center justify-center text-center ${
              compact ? "p-3 py-4" : "p-6"
            }`}
          >
            <h3 className="text-sm font-bold text-muted-foreground mb-1">Raccourcis</h3>
            <div className={`grid grid-cols-3 w-full max-w-md ${compact ? "gap-2 mt-2" : "gap-3 mt-4"}`}>
              <Link
                href="/dashboard/sales/invoices/new"
                className={`flex flex-col items-center rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors ${
                  compact ? "gap-1.5 p-2.5" : "gap-2 p-4"
                }`}
              >
                <FileText className={compact ? "h-4 w-4 text-primary" : "h-5 w-5 text-primary"} />
                <span className="text-xs font-medium">Facture</span>
              </Link>
              <Link
                href="/dashboard/sales/delivery-notes/new"
                className={`flex flex-col items-center rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors ${
                  compact ? "gap-1.5 p-2.5" : "gap-2 p-4"
                }`}
              >
                <Truck className={compact ? "h-4 w-4 text-primary" : "h-5 w-5 text-primary"} />
                <span className="text-xs font-medium">BL</span>
              </Link>
              <Link
                href="/dashboard/sales/quotes/new"
                className={`flex flex-col items-center rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors ${
                  compact ? "gap-1.5 p-2.5" : "gap-2 p-4"
                }`}
              >
                <FileSignature className={compact ? "h-4 w-4 text-primary" : "h-5 w-5 text-primary"} />
                <span className="text-xs font-medium">Devis</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
