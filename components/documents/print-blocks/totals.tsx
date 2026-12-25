import { formatMoney, taxSummaryRows } from "@/lib/document-print-data"
import { tint, headerColor, opt, type BlockProps } from "./shared"

/** Totals row as three boxed cells: HT, TVA and Net à payer. */
export function TotalsBlock({ data, theme, options }: BlockProps) {
  const simple = (opt(options, "variant", "full") as "full" | "simple") === "simple"
  const taxAmount = data.totalTtc - data.totalHt
  const navy = headerColor(theme)
  const band = tint(theme.accent, 10)

  const cellStyle = {
    backgroundColor: band,
    border: `1px solid ${navy}`,
    borderRadius: 4,
  }

  if (simple) {
    return (
      <div className="flex justify-end mb-4">
        <div className="flex justify-between items-center gap-8 min-w-[240px] px-3 py-2" style={cellStyle}>
          <span className="font-bold text-[13px]" style={{ color: navy }}>
            Total :
          </span>
          <span className="font-bold text-[13px]" style={{ color: navy }}>
            {formatMoney(data.totalTtc)}
          </span>
        </div>
      </div>
    )
  }

  // Label the VAT cell with the single non-zero rate when the items agree
  // (the reference invoice reads "TVA 20 %"); otherwise stay generic.
  const rates = Array.from(new Set(taxSummaryRows(data.items).filter((r) => r.rate > 0 && r.base > 0).map((r) => r.rate)))
  const vatCellLabel = rates.length === 1 ? `TVA ${rates[0]} % :` : "TVA :"

  const cells: Array<[string, string]> = [
    ["Montant HT :", formatMoney(data.totalHt)],
    [vatCellLabel, formatMoney(taxAmount)],
    ["Net à Payer TTC :", formatMoney(data.totalTtc)],
  ]

  return (
    <div className="grid grid-cols-3 gap-4 mb-4">
      {cells.map(([label, value]) => (
        <div key={label} className="flex justify-between items-center px-3 py-2" style={cellStyle}>
          <span className="font-bold text-[13px]" style={{ color: navy }}>
            {label}
          </span>
          <span className="font-bold text-[13px]" style={{ color: navy }}>
            {value}
          </span>
        </div>
      ))}
    </div>
  )
}
