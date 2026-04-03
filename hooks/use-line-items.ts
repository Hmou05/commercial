"use client"

import { useState, useCallback, useMemo } from "react"
import type { Product } from "@/lib/types"

export interface LineItem {
  id: number | number
  product_id: number | ""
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

  const updateLine = (id: number | number, updates: Partial<LineItem>) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id === id) {
          const updatedLine = { ...line, ...updates }

          // Recalculate totals
          const netAmount = updatedLine.qte * (updatedLine.price || 0)
          const taxAmount = (netAmount * (updatedLine.tax_rate || 0)) / 100
          const totalAmount = netAmount + taxAmount

          return {
            ...updatedLine,
            net_amount: netAmount,
            tax_amount: taxAmount,
            total_amount: totalAmount,
          }
        }
        return line
      }),
    )
  }

  const selectProduct = (lineId: number | number, productId: number) => {
    const product = products.find((p) => p.id === productId)
    if (!product) return

    const price = (product as any)[priceField] as number

    updateLine(lineId, {
      product_id: productId,
      product_name: product.name,
      price: price,
      tax_rate: product.tax_rate,
    })
  }

  const removeLine = useCallback((id: number | number) => {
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
  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => ({
        totalHt: acc.totalHt + (line.net_amount || 0),
        totalTax: acc.totalTax + (line.tax_amount || 0),
        totalTtc: acc.totalTtc + (line.total_amount || 0),
      }),
      { totalHt: 0, totalTax: 0, totalTtc: 0 },
    )
  }, [lines])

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
