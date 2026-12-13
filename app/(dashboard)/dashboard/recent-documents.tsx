"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { FileText, Truck, FileSignature } from "lucide-react"

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  paid: "default",
  unpaid: "secondary",
  overdue: "destructive",
  partial: "secondary",
  draft: "outline",
  validated: "default",
  accepted: "default",
  rejected: "destructive",
}

const statusLabel: Record<string, string> = {
  paid: "Payée",
  unpaid: "Impayée",
  overdue: "En retard",
  partial: "Partielle",
  draft: "Brouillon",
  validated: "Validé",
  accepted: "Accepté",
  rejected: "Rejeté",
}

function fmt(n: number) {
  return n.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })
}

function RecentInvoices({ data }: { data: any[] }) {
  return (
    <Card className="border-none shadow-sm bg-card border border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-bold">Dernières Factures</CardTitle>
        </div>
        <Link href="/dashboard/sales/invoices" className="text-xs text-primary font-medium hover:underline">
          Voir tout
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {data.length === 0 ? (
          <p className="text-xs text-muted-foreground px-6 pb-4">Aucune facture</p>
        ) : (
          <div className="divide-y divide-border/40">
            {data.map((inv) => (
              <Link
                key={inv.id}
                href={`/dashboard/sales/invoices/${inv.id}`}
                className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">FA-{inv.invoice_number}</span>
                  <span className="text-xs text-muted-foreground truncate">{inv.customer_name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{fmt(Number(inv.total_ttc))}</span>
                  <Badge variant={statusVariant[inv.status] || "outline"} className="text-xs">
                    {statusLabel[inv.status] || inv.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function RecentDeliveryNotes({ data }: { data: any[] }) {
  return (
    <Card className="border-none shadow-sm bg-card border border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-bold">Bons de Livraison</CardTitle>
        </div>
        <Link href="/dashboard/sales/delivery-notes" className="text-xs text-primary font-medium hover:underline">
          Voir tout
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {data.length === 0 ? (
          <p className="text-xs text-muted-foreground px-6 pb-4">Aucun bon de livraison</p>
        ) : (
          <div className="divide-y divide-border/40">
            {data.map((dn) => (
              <Link
                key={dn.id}
                href={`/dashboard/sales/delivery-notes/${dn.id}`}
                className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">BL-{dn.delivery_note_number}</span>
                  <span className="text-xs text-muted-foreground truncate">{dn.customer_name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{fmt(Number(dn.total_ttc))}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={statusVariant[dn.status] || "outline"} className="text-xs">
                      {statusLabel[dn.status] || dn.status}
                    </Badge>
                    {dn.invoiced && (
                      <Badge variant="default" className="text-xs bg-blue-500/10 text-blue-600 border-none">
                        Facturé
                      </Badge>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function RecentQuotes({ data }: { data: any[] }) {
  return (
    <Card className="border-none shadow-sm bg-card border border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <FileSignature className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-bold">Devis Récents</CardTitle>
        </div>
        <Link href="/dashboard/sales/quotes" className="text-xs text-primary font-medium hover:underline">
          Voir tout
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {data.length === 0 ? (
          <p className="text-xs text-muted-foreground px-6 pb-4">Aucun devis</p>
        ) : (
          <div className="divide-y divide-border/40">
            {data.map((q) => (
              <Link
                key={q.id}
                href={`/dashboard/sales/quotes/${q.id}`}
                className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">DE-{q.quote_number}</span>
                  <span className="text-xs text-muted-foreground truncate">{q.customer_name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{fmt(Number(q.total_ttc))}</span>
                  <Badge variant={statusVariant[q.status] || "outline"} className="text-xs">
                    {statusLabel[q.status] || q.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function RecentDocuments({
  invoices,
  deliveryNotes,
  quotes,
}: {
  invoices: any[]
  deliveryNotes: any[]
  quotes: any[]
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <RecentInvoices data={invoices} />
      <RecentDeliveryNotes data={deliveryNotes} />
      <RecentQuotes data={quotes} />
    </div>
  )
}
