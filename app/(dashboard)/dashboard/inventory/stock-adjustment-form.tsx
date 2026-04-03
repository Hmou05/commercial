"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { adjustStock } from "./actions"

interface StockItem {
  id: number
  product_id: number
  product_name: string
  warehouse_id: number
  warehouse_name: string
  qty: number
  stock_alert: number
}

interface StockAdjustmentFormProps {
  stock: StockItem
  onSuccess: () => void
}

export function StockAdjustmentForm({ stock, onSuccess }: StockAdjustmentFormProps) {
  const [loading, setLoading] = useState(false)
  const [adjustmentType, setAdjustmentType] = useState<"add" | "remove">("add")

  async function handleSubmit(formData: FormData) {
    setLoading(true)

    const quantity = Number.parseFloat(formData.get("quantity") as string)

    const result = await adjustStock({
      productId: Number(stock.product_id),
      warehouseId: Number(stock.warehouse_id),
      quantity: quantity,
      reason: adjustmentType === "add" ? "in" : "out",
      source: (formData.get("source") as any) || "manual",
    })

    if (result.success) {
      toast.success("Stock adjusted successfully")
      onSuccess()
    } else {
      toast.error(result.error || "Failed to adjust stock")
    }

    setLoading(false)
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="rounded-md bg-muted p-4">
        <p className="text-sm font-medium">{stock.product_name}</p>
        <p className="text-sm text-muted-foreground">{stock.warehouse_name}</p>
        <p className="mt-2 text-lg font-semibold">
          Current Stock: <span className="font-mono">{stock.qty}</span>
        </p>
      </div>

      <div className="space-y-2">
        <Label>Adjustment Type</Label>
        <Select value={adjustmentType} onValueChange={(v) => setAdjustmentType(v as "add" | "remove")}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="add">Add Stock</SelectItem>
            <SelectItem value="remove">Remove Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="quantity">Quantity</Label>
        <Input
          id="quantity"
          name="quantity"
          type="number"
          step="0.001"
          min="0.001"
          max={adjustmentType === "remove" ? stock.qty : undefined}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="source">Source / Reason</Label>
        <Select name="source" defaultValue="manual" required>
          <SelectTrigger>
            <SelectValue placeholder="Select source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="manual">Manual Adjustment</SelectItem>
            <SelectItem value="purchase">Purchase Receipt</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Adjusting..." : "Adjust Stock"}
        </Button>
      </div>
    </form>
  )
}
