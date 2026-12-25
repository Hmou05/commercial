"use client"

import { useState, useCallback, useMemo } from "react"
import type { Product } from "@/lib/types"
import { computeLineTotals, computeTotals } from "@/lib/line-items-math"

export interface LineItem {
  /** Client-side temp row id (not a database id). */
  id: number
  /** Database product id (uuid string), or "" while unselected. */
  product_id: string | ""
  product_name: string
  qte: number
  price: number
  tax_rate: number
  net_amount: number
  tax_amount: number
  total_amount: number
}

export interface UseLineItemsOptions {
  products: (Product & { tax_rate?: number })[]
  initialLines?: LineItem[]
  priceField?: "sell_price" | "buy_price_ht" | "buy_price_ttc"
}

export function useLineItems({ products, initialLines = [], priceField = "sell_price" }: UseLineItemsOptions) {
  const [lines, setLines] = useState<LineItem[]>(initialLines)

  const addLine = useCallback(() => {
    setLines((prev) => [
      ...prev,
      {
        id: Math.random(),
        product_id: "",
        product_name: "",
        qte: 1,
        price: 0,
        tax_rate: 0,
        net_amount: 0,
        tax_amount: 0,
        total_amount: 0,
      },
    ])
  }, [])

  const updateLine = (id: number, updates: Partial<LineItem>) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id === id) {
          const updatedLine = { ...line, ...updates }

          // Recalculate totals (formulas live in lib/line-items-math)
          return {
            ...updatedLine,
            ...computeLineTotals(updatedLine),
          }
        }
        return line
      }),
    )
  }

  const selectProduct = (lineId: number, productId: string) => {
    const product = products.find((p) => p.id === productId)
    if (!product) return

    const price = (product as any)[priceField] as number

    updateLine(lineId, {
      product_id: productId,
      product_name: product.name,
      price: price,
      tax_rate: product.tax_rate ?? 0,
    })
  }

  const removeLine = useCallback((id: number) => {
    setLines((prev) => prev.filter((line) => line.id !== id))
  }, [])

  const moveLine = useCallback((index: number, direction: "up" | "down") => {
    setLines((prev) => {
      const newLines = [...prev]
      const targetIndex = direction === "up" ? index - 1 : index + 1

      if (targetIndex < 0 || targetIndex >= newLines.length) return prev

      const temp = newLines[index]
      newLines[index] = newLines[targetIndex]
      newLines[targetIndex] = temp

      return newLines
    })
  }, [])

  // Calculate Totals
  const totals = useMemo(() => computeTotals(lines), [lines])

  const updateAllTaxRates = useCallback((rate: number) => {
    setLines((prev) =>
      prev.map((line) => {
        const netAmount = line.qte * line.price
        const taxAmount = (netAmount * rate) / 100
        const totalAmount = netAmount + taxAmount
        return {
          ...line,
          tax_rate: rate,
          tax_amount: taxAmount,
          total_amount: totalAmount,
        }
      }),
    )
  }, [])

  const getSubmitData = () => {
    return lines.map((line, index) => ({
      order_no: index + 1,
      product_id: line.product_id,
      qte: line.qte,
      price: line.price,
      net_amount: line.net_amount || 0,
      tax_amount: line.tax_amount || 0,
      total_amount: line.total_amount || 0,
      tax_rate: line.tax_rate || 0,
    }))
  }

  const isValid = useMemo(() => lines.length > 0 && lines.every((line) => line.product_id && line.qte > 0), [lines])

  return {
    lines,
    setLines,
    addLine,
    updateLine,
    updateAllTaxRates,
    selectProduct,
    removeLine,
    moveLine,
    totalAmount: totals.totalTtc,
    totals,
    isValid,
    getSubmitData,
  }
}
