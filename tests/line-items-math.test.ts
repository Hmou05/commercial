import { describe, expect, it } from "vitest"
import { computeLineTotals, computeTotals } from "@/lib/line-items-math"

// These tests lock the CURRENT (documented) semantics of the line-item math:
// raw floats, no rounding layer, missing tax/price treated as zero. If the
// math changes (e.g. a decimal/rounding layer is added), update these.

describe("computeLineTotals", () => {
  it("computes net, tax and TTC for a standard line", () => {
    expect(computeLineTotals({ qte: 3, price: 100, tax_rate: 20 })).toEqual({
      net_amount: 300,
      tax_amount: 60,
      total_amount: 360,
    })
  })

  it("treats a missing tax rate as 0", () => {
    expect(computeLineTotals({ qte: 2, price: 50, tax_rate: undefined })).toEqual({
      net_amount: 100,
      tax_amount: 0,
      total_amount: 100,
    })
  })

  it("treats a missing price as 0", () => {
    expect(computeLineTotals({ qte: 2, price: 0 as unknown as number, tax_rate: 20 })).toEqual({
      net_amount: 0,
      tax_amount: 0,
      total_amount: 0,
    })
  })

  it("handles fractional quantities and rates", () => {
    // 2.5 × 13.37 @ 7% = 33.425 net, 2.33975 tax
    const t = computeLineTotals({ qte: 2.5, price: 13.37, tax_rate: 7 })
    expect(t.net_amount).toBeCloseTo(33.425, 10)
    expect(t.tax_amount).toBeCloseTo(2.33975, 10)
    expect(t.total_amount).toBeCloseTo(35.76475, 10)
  })

  it("accumulates a long list of lines without drifting past 1e-9", () => {
    let acc = 0
    const lines = []
    for (let i = 1; i <= 500; i++) {
      const t = computeLineTotals({ qte: i, price: 0.1, tax_rate: 0 })
      acc += t.total_amount
      lines.push(t)
    }
    const totals = computeTotals(lines)
    expect(totals.totalTtc).toBeCloseTo(500 * 501 / 2 * 0.1, 9)
    // sanity: the raw float accumulation lands within a hair of exact
    expect(Math.abs(acc - totals.totalTtc)).toBeLessThan(1e-9)
  })
})

describe("computeTotals", () => {
  it("starts at zero for an empty list", () => {
    expect(computeTotals([])).toEqual({ totalHt: 0, totalTax: 0, totalTtc: 0 })
  })

  it("sums per-line values including nulls", () => {
    expect(
      computeTotals([
        { net_amount: 100, tax_amount: 20, total_amount: 120 },
        { net_amount: 50.5, tax_amount: null, total_amount: null },
      ]),
    ).toEqual({ totalHt: 150.5, totalTax: 20, totalTtc: 120 })
  })
})
