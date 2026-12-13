import { getSession } from "@/lib/auth"
import { DashboardMetrics } from "./dashboard-metrics"
import { SalesTrendChart } from "./sales-trend-chart"
import { QuickStats } from "./quick-stats"
import { RecentDocuments } from "./recent-documents"
import { LowStockList } from "./low-stock-list"
import {
  getDashboardMetrics,
  getLatestInvoices,
  getLatestDeliveryNotes,
  getLatestQuotes,
  getLowStockProducts,
  getTodayStats,
  getSalesTrend,
} from "./queries"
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

export default async function DashboardPage() {
  const session = await getSession()

  const [metrics, invoices, deliveryNotes, quotes, lowStock, todayStats, salesTrend] = await Promise.all([
    getDashboardMetrics(),
    getLatestInvoices(),
    getLatestDeliveryNotes(),
    getLatestQuotes(),
    getLowStockProducts(),
    getTodayStats(),
    getSalesTrend(),
  ])

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 mb-8">
        <PageHeader
          title="Tableau de Bord"
          description={`Bon retour, ${session?.name?.split(" ")[0] || "Utilisateur"}.`}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-10 px-5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 transition-all flex items-center gap-2">
              <Plus className="h-4 w-4" />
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

      <div className="space-y-6">
        <div>
          <DashboardMetrics metrics={metrics} />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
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

        <div className="grid gap-6 lg:grid-cols-2">
          <LowStockList products={lowStock} />
          <div className="glass rounded-lg p-6 flex flex-col items-center justify-center text-center">
            <h3 className="text-sm font-bold text-muted-foreground mb-1">Raccourcis</h3>
            <div className="grid grid-cols-3 gap-3 mt-4 w-full max-w-md">
              <Link
                href="/dashboard/sales/invoices/new"
                className="flex flex-col items-center gap-2 p-4 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors"
              >
                <FileText className="h-5 w-5 text-primary" />
                <span className="text-[10px] font-medium">Facture</span>
              </Link>
              <Link
                href="/dashboard/sales/delivery-notes/new"
                className="flex flex-col items-center gap-2 p-4 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors"
              >
                <Truck className="h-5 w-5 text-primary" />
                <span className="text-[10px] font-medium">BL</span>
              </Link>
              <Link
                href="/dashboard/sales/quotes/new"
                className="flex flex-col items-center gap-2 p-4 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors"
              >
                <FileSignature className="h-5 w-5 text-primary" />
                <span className="text-[10px] font-medium">Devis</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
