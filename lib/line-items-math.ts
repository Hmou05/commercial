// Pure per-line money math, mirrored 1:1 from the original hook implementation.
// Same formulas, same defaults (missing tax_rate or price => 0), no rounding
// layer (values are stored raw, exactly like the forms that display them).

export interface LineTotalsInput {
  qte: number
  price: number
  tax_rate?: number | null
}

export interface LineTotals {
  net_amount: number
  tax_amount: number
  total_amount: number
}

export function computeLineTotals({ qte, price, tax_rate }: LineTotalsInput): LineTotals {
  const netAmount = qte * (price || 0)
  const taxAmount = (netAmount * (tax_rate || 0)) / 100
  const totalAmount = netAmount + taxAmount
  return { net_amount: netAmount, tax_amount: taxAmount, total_amount: totalAmount }
}

export interface SumTotalsInput {
  net_amount?: number | null
  tax_amount?: number | null
  total_amount?: number | null
}

export interface InvoiceTotals {
  totalHt: number
  totalTax: number
  totalTtc: number
}

export function computeTotals(lines: SumTotalsInput[]): InvoiceTotals {
  return lines.reduce(
    (acc, line) => ({
      totalHt: acc.totalHt + (line.net_amount || 0),
      totalTax: acc.totalTax + (line.tax_amount || 0),
      totalTtc: acc.totalTtc + (line.total_amount || 0),
    }),
    { totalHt: 0, totalTax: 0, totalTtc: 0 },
  )
}
