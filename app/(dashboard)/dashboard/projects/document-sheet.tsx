"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StatusBadge, statusToneOf } from "@/components/ui/status-badge"
import { ExternalLink, FileBox, Wallet } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency } from "@/lib/utils"
import { createDeliveryNoteFromQuote } from "../sales/delivery-notes/actions"
import {
  getProjectDocumentDetail,
  type ProjectDocumentData,
  type ProjectDocumentRef,
} from "./actions"

const CHEQUE_STATUS_LABELS: Record<string, string> = {
  unclaimed: "Non encaissé",
  claimed: "Encaissé",
  cancelled: "Annulé",
}

interface ProjectDocumentSheetProps {
  projectId: string
  docRef: ProjectDocumentRef | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function docLabel(data: ProjectDocumentData): string {
  switch (data.kind) {
    case "quote":
      return `DEV-${data.number}`
    case "delivery_note":
      return `BL-${data.number}`
    case "invoice":
      return `FA-${data.number}`
    case "payment":
      return `PA-${data.number}`
  }
}

function docDescription(data: ProjectDocumentData): string {
  switch (data.kind) {
    case "quote":
      return data.title ? `« ${data.title} » · ${data.customer_name}` : data.customer_name
    case "delivery_note":
      return `${data.customer_name}${data.warehouse_name ? ` · ${data.warehouse_name}` : ""}`
    case "invoice":
      return data.customer_name
    case "payment":
      return `${data.method.toUpperCase()} · ${formatCurrency(data.amount)}`
  }
}

function docDetailPath(data: ProjectDocumentData): string {
  switch (data.kind) {
    case "quote":
      return `/dashboard/sales/quotes/${data.id}`
    case "delivery_note":
      return `/dashboard/sales/delivery-notes/${data.id}`
    case "invoice":
      return `/dashboard/sales/invoices/${data.id}`
    case "payment":
      return `/dashboard/sales/payments/${data.id}`
  }
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("fr-FR")
}

function ItemsTable({
  items,
  totalLabel,
}: {
  items: Array<{ product_name: string; qty: number; price: number; total: number }>
  totalLabel: "Total TTC" | "Total HT"
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Article</TableHead>
          <TableHead className="text-right">Qté</TableHead>
          <TableHead className="text-right">P.U.</TableHead>
          <TableHead className="text-right">{totalLabel}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item, index) => (
          <TableRow key={index}>
            <TableCell>{item.product_name}</TableCell>
            <TableCell className="text-right">{item.qty}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.price)}</TableCell>
            <TableCell className="text-right font-medium">{formatCurrency(item.total)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-dashed last:border-0">
      <span className="shrink-0 text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-right text-sm font-medium">{children}</span>
    </div>
  )
}

// The sheet the project workspace opens instead of navigating away: a
// read-only fiche of the document (items, totals, statuses) with the links
// and conversions that make sense in place.
export function ProjectDocumentSheet({ projectId, docRef, open, onOpenChange }: ProjectDocumentSheetProps) {
  const router = useRouter()
  const [data, setData] = useState<ProjectDocumentData | null>(null)
  const [loading, setLoading] = useState(false)
  const [converting, setConverting] = useState(false)

  useEffect(() => {
    if (!open || !docRef) return
    let cancelled = false
    setLoading(true)
    setData(null)
    getProjectDocumentDetail(docRef)
      .then((result) => {
        if (cancelled) return
        if (result.success && result.data) {
          setData(result.data)
        } else {
          toast.error(result.error || "Échec du chargement du document.")
          onOpenChange(false)
        }
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoading(false)
        toast.error("Échec du chargement du document.")
        onOpenChange(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docRef?.kind, docRef?.id])

  async function convertQuoteToDeliveryNote(quoteId: string) {
    setConverting(true)
    try {
      const result = await createDeliveryNoteFromQuote(quoteId)
      if (result.success && result.id) {
        toast.success("Bon de livraison créé depuis le devis")
        onOpenChange(false)
        router.push(`/dashboard/sales/delivery-notes/${result.id}`)
      } else {
        toast.error(result.error || "Échec de la conversion")
      }
    } finally {
      setConverting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 sm:max-w-2xl">
        {loading || !data ? (
          <SheetHeader>
            <SheetTitle>{docRef ? "Chargement…" : "Document"}</SheetTitle>
          </SheetHeader>
        ) : (
          <>
            <SheetHeader className="border-b">
              <div className="flex items-center gap-3 pr-8">
                <SheetTitle>{docLabel(data)}</SheetTitle>
                {data.kind !== "payment" && (
                  <StatusBadge tone={statusToneOf(data.status)}>
                    {data.status.toLowerCase()}
                  </StatusBadge>
                )}
                {data.kind === "delivery_note" && data.invoiced && (
                  <StatusBadge tone="blue">facturé</StatusBadge>
                )}
              </div>
              <SheetDescription>{docDescription(data)}</SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto p-4">
              {/* Meta */}
              <div>
                {data.kind === "quote" && (
                  <>
                    <MetaRow label="Client">{data.customer_name}</MetaRow>
                    {data.title && <MetaRow label="Titre">{data.title}</MetaRow>}
                    <MetaRow label="Date">{formatDate(data.date)}</MetaRow>
                  </>
                )}
                {data.kind === "delivery_note" && (
                  <>
                    <MetaRow label="Client">{data.customer_name}</MetaRow>
                    <MetaRow label="Entrepôt">{data.warehouse_name ?? "—"}</MetaRow>
                    <MetaRow label="Date">{formatDate(data.date)}</MetaRow>
                    <MetaRow label="Facturé">{data.invoiced ? "Oui" : "Non"}</MetaRow>
                  </>
                )}
                {data.kind === "invoice" && (
                  <>
                    <MetaRow label="Client">{data.customer_name}</MetaRow>
                    <MetaRow label="Date">{formatDate(data.date)}</MetaRow>
                    <MetaRow label="Échéance">{formatDate(data.due_date)}</MetaRow>
                    <MetaRow label="Statut">{data.status.toLowerCase()}</MetaRow>
                  </>
                )}
                {data.kind === "payment" && (
                  <>
                    <MetaRow label="Date">{formatDate(data.created_at)}</MetaRow>
                    <MetaRow label="Mode">{data.method.toUpperCase()}</MetaRow>
                    {data.cheque_date && <MetaRow label="Date du chèque/LCN">{formatDate(data.cheque_date)}</MetaRow>}
                    {data.claiming_date && <MetaRow label="Encaissement">{formatDate(data.claiming_date)}</MetaRow>}
                    {data.cheque_status && (
                      <MetaRow label="Statut">{CHEQUE_STATUS_LABELS[data.cheque_status] ?? data.cheque_status}</MetaRow>
                    )}
                  </>
                )}
              </div>

              {/* Items / allocations */}
              {data.kind === "payment" ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Factures payées</h4>
                  {data.allocations.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Aucune affectation.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Facture</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Montant affecté</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.allocations.map((allocation, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">FA-{allocation.invoice_number}</TableCell>
                            <TableCell>{formatDate(allocation.date)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(allocation.amount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Articles</h4>
                  <ItemsTable
                    items={data.items}
                    totalLabel={data.kind === "invoice" ? "Total HT" : "Total TTC"}
                  />
                </div>
              )}

              {/* Totals */}
              {data.kind === "payment" ? (
                <div className="flex items-center justify-between rounded-md bg-muted/50 px-4 py-3">
                  <span className="text-sm font-medium">Montant</span>
                  <span className="text-lg font-semibold">{formatCurrency(data.amount)}</span>
                </div>
              ) : (
                <div className="space-y-2 rounded-md bg-muted/50 px-4 py-3">
                  {data.kind === "quote" && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Total HT</span>
                        <span>{formatCurrency(data.total_ht)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">TVA</span>
                        <span>{formatCurrency(data.total_ttc - data.total_ht)}</span>
                      </div>
                    </>
                  )}
                  {data.kind === "delivery_note" && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Total HT</span>
                        <span>{formatCurrency(data.total_ht)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">TVA</span>
                        <span>{formatCurrency(data.tva)}</span>
                      </div>
                    </>
                  )}
                  {data.kind === "invoice" && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Total HT</span>
                        <span>{formatCurrency(data.total_ht)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">TVA</span>
                        <span>{formatCurrency(data.total_tva)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Payé</span>
                        <span>{formatCurrency(data.amount_paid)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Reste à payer</span>
                        <span className="font-medium text-orange-600">
                          {formatCurrency(Math.max(0, data.total_ttc - data.amount_paid))}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between border-t pt-2 text-base font-semibold">
                    <span>Total TTC</span>
                    <span>{formatCurrency(data.total_ttc)}</span>
                  </div>
                </div>
              )}

              {data.kind === "delivery_note" && data.notes ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Notes</h4>
                  <p className="text-sm text-muted-foreground">{data.notes}</p>
                </div>
              ) : null}
              {data.kind === "payment" && data.notes ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Notes</h4>
                  <p className="text-sm text-muted-foreground">{data.notes}</p>
                </div>
              ) : null}
            </div>

            <SheetFooter className="flex-row items-center border-t">
              {data.kind === "quote" && (
                <Button
                  type="button"
                  size="sm"
                  disabled={converting}
                  onClick={() => convertQuoteToDeliveryNote(data.id)}
                >
                  <FileBox className="mr-2 h-4 w-4" />
                  {converting ? "Conversion…" : "→ Bon de livraison"}
                </Button>
              )}
              {data.kind === "invoice" && (
                <Button type="button" size="sm" asChild>
                  <Link href={`/dashboard/sales/payments/new?invoice=${data.id}&project=${projectId}`}>
                    <Wallet className="mr-2 h-4 w-4" />
                    Encaisser
                  </Link>
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" asChild className="ml-auto">
                <Link href={docDetailPath(data)}>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Ouvrir la page
                </Link>
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
