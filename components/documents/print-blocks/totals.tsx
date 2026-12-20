import { formatMoney } from "@/lib/document-print-data"
import { opt, type BlockProps } from "./shared"

/** Totals bar: HT / TVA / Net à payer, or a single total. */
export function TotalsBlock({ data, options }: BlockProps) {
  const simple = (opt(options, "variant", "full") as "full" | "simple") === "simple"
  const taxAmount = data.totalTtc - data.totalHt

  if (simple) {
    return (
      <div className="flex justify-end items-center gap-6 px-4 py-2 border-t-2 border-black font-black text-sm uppercase mb-4">
        <span>Total</span>
        <span>{formatMoney(data.totalTtc)}</span>
      </div>
    )
  }

  return (
    <div className="flex justify-between items-center px-4 py-2 border-t-2 border-black font-black text-sm uppercase mb-4">
      <div className="flex gap-4">
        <span>Total HT</span>
        <span>{formatMoney(data.totalHt)}</span>
      </div>
      <div className="flex gap-4">
        <span>TVA</span>
        <span>{formatMoney(taxAmount)}</span>
      </div>
      <div className="flex gap-4">
        <span>Net à Payer TTC</span>
        <span>{formatMoney(data.totalTtc)}</span>
      </div>
    </div>
  )
}
