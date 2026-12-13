"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2 } from "lucide-react"
import { createReturn } from "./actions"
import { useToast } from "@/hooks/use-toast"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/utils"

interface ReturnFormProps {
  customers: { id: number; name: string }[]
  products: { id: number; name: string; price_ttc: number }[]
  initialData?: any
}

interface ReturnItem {
  product_id: number
  quantity: number
  price: number
}

export default function ReturnForm({ customers, products, initialData }: ReturnFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState(initialData?.customer_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.return_date ? new Date(initialData.return_date) : new Date())
  const [reason, setReason] = useState(initialData?.reason || "")
  const [items, setItems] = useState<ReturnItem[]>(initialData?.items || [{ product_id: "", quantity: 1, price: 0 }])

  const addItem = () => {
    setItems([...items, { product_id: "", quantity: 1, price: 0 }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof ReturnItem, value: string | number) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }

    // Auto-populate price when product is selected
    if (field === "product_id") {
      const product = products.find((p) => p.id === value)
      if (product) {
        newItems[index].price = product.price_ttc
      }
    }

    setItems(newItems)
  }

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!customerId) {
      toast({
        title: "Error",
        description: "Please select a customer",
        variant: "destructive",
      })
      return
    }

    if (items.length === 0 || items.some((item) => !item.product_id || item.quantity <= 0)) {
      toast({
        title: "Error",
        description: "Please add at least one valid product",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append("customer_id", customerId)
      formData.append("return_date", date?.toISOString() || new Date().toISOString())
      formData.append("reason", reason)
      formData.append("items", JSON.stringify(items))
      formData.append("total", calculateTotal().toString())

      const result = await createReturn(formData)

      if (result && "success" in result && result.success) {
        toast({
          title: "Success",
          description: "Return created successfully",
        })
        router.push("/dashboard/sales/returns")
        router.refresh()
      } else {
        toast({
          title: "Error",
          description: (result as any)?.error || "Failed to create return",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create return",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Return Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Client *</Label>
              <EntitySearch
                entities={customers}
                value={customerId}
                onSelect={setCustomerId}
                placeholder="Sélectionner un client"
              />
            </div>
            <div className="space-y-2">
              <Label>Date de Retour</Label>
              <DatePicker
                date={date}
                setDate={setDate}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="reason">Reason for Return</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for return (optional)"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Return Items</span>
            <Button type="button" onClick={addItem} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item, index) => (
            <div key={index} className="flex gap-4 items-end border-b pb-4">
              <div className="flex-1">
                <Label>Product</Label>
                <Select value={item.product_id} onValueChange={(value) => updateItem(index, "product_id", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-24">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", Number.parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="w-32">
                <Label>Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={item.price}
                  onChange={(e) => updateItem(index, "price", Number.parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="w-32">
                <Label>Total</Label>
                <Input type="text" value={(item.quantity * item.price).toFixed(2)} disabled className="bg-muted" />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          <div className="flex justify-end pt-4 border-t">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="text-2xl font-bold">{calculateTotal().toFixed(2)} MAD</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/sales/returns")}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Return"}
        </Button>
      </div>
    </form>
  )
}
