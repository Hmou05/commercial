"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { AlertCircle } from "lucide-react"
import { getAvailableStock } from "@/lib/stock-reservation-service"

interface StockReservationIndicatorProps {
  productId: number
  warehouseId: number
  totalStock: number
}

export function StockReservationIndicator({ productId, warehouseId, totalStock }: StockReservationIndicatorProps) {
  const [available, setAvailable] = useState<number>(totalStock)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAvailableStock()
  }, [productId, warehouseId])

  async function loadAvailableStock() {
    setLoading(true)
    const availableQty = await getAvailableStock(productId, warehouseId)
    setAvailable(availableQty)
    setLoading(false)
  }

  const reserved = totalStock - available

  if (loading) {
    return <span className="text-sm text-muted-foreground">Loading...</span>
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm">
        <span className="font-semibold">{available}</span> / {totalStock}
      </span>
      {reserved > 0 && (
        <Badge variant="outline" className="text-xs">
          <AlertCircle className="h-3 w-3 mr-1" />
          {reserved} reserved
        </Badge>
      )}
    </div>
  )
}
