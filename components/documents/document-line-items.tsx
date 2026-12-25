import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatCurrency,  cn } from "@/lib/utils"

// Read-only document line items, identical across all document types
// (invoices, delivery notes, quotes, purchase orders): Code | Article |
// Qté | Prix HT | Prix TTC | Montant TTC | TVA. Prices are read as
// HT unit prices (what every item table stores); tax comes from the
// product as tax_rate.
export interface DocumentLineItem {
  product_id?: string | null
  product_name?: string | null
  qty?: number | null
  price?: number | null
  total?: number | null
  tax_rate?: number | null
}

// Short display code for a product: the first 8 hex chars of its uuid id.
export function formatProductCode(productId: string | null | undefined): string {
  if (!productId) return "—"
  return productId.replace(/-/g, "").slice(0, 8).toUpperCase()
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function computeLineMoney(item: DocumentLineItem) {
  const qty = toNumber(item.qty)
  const priceHt = toNumber(item.price)
  const taxRate = toNumber(item.tax_rate)
  const taxUnit = priceHt * (taxRate / 100)
  return {
    qty,
    priceHt,
    taxRate,
    priceTtc: priceHt + taxUnit,
    totalHt: qty * priceHt,
    totalTtc: qty * (priceHt + taxUnit),
    totalTax: qty * taxUnit,
  }
}

function money(value: number): string {
  return formatCurrency(value)
}

export function DocumentLineItems({ items }: { items: DocumentLineItem[] | undefined | null }) {
  const rows = [...(items ?? [])].map((item) => ({ item, m: computeLineMoney(item) }))
  const totals = rows.reduce(
    (acc, r) => ({
      ht: acc.ht + r.m.totalHt,
      tax: acc.tax + r.m.totalTax,
      ttc: acc.ttc + r.m.totalTtc,
    }),
    { ht: 0, tax: 0, ttc: 0 },
  )

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[90px]">Code</TableHead>
            <TableHead className="min-w-[220px]">Article</TableHead>
            <TableHead className="w-[70px] text-right">Qté</TableHead>
            <TableHead className="w-[110px] text-right">Prix HT</TableHead>
            <TableHead className="w-[110px] text-right">Prix TTC</TableHead>
            <TableHead className="w-[120px] text-right">Montant TTC</TableHead>
            <TableHead className="w-[80px] text-right">TVA</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                Aucun article
              </TableCell>
            </TableRow>
          ) : (
            rows.map(({ item, m }, index) => (
              <TableRow key={item.product_id ?? `${item.product_name}-${index}`}>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {formatProductCode(item.product_id)}
                </TableCell>
                <TableCell className="font-medium">{item.product_name ?? "—"}</TableCell>
                <TableCell className="text-right font-mono">{m.qty.toLocaleString("fr-FR")}</TableCell>
                <TableCell className="text-right font-mono">{money(m.priceHt)}</TableCell>
                <TableCell className="text-right font-mono">{money(m.priceTtc)}</TableCell>
                <TableCell className={cn("text-right font-mono font-semibold")}>{money(m.totalTtc)}</TableCell>
                <TableCell className="text-right font-mono text-muted-foreground">
                  {m.taxRate.toLocaleString("fr-FR")} %
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {rows.length > 0 && (
        <div className="ml-auto mt-3 w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total HT</span>
            <span className="font-mono font-medium">{money(totals.ht)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">TVA</span>
            <span className="font-mono font-medium">{money(totals.tax)}</span>
          </div>
          <div className="flex justify-between border-t pt-1 text-base font-semibold">
            <span>Total TTC</span>
            <span className="font-mono">{money(totals.ttc)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
