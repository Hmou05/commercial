"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createPromotion, updatePromotion } from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

export function PromotionForm({ products, promotion }: { products: any[]; promotion?: any }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<string[]>(promotion?.products || [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    try {
      const formData = new FormData(e.currentTarget)
      const data = {
        name: formData.get("name") as string,
        description: formData.get("description") as string,
        discount_type: formData.get("discount_type") as "percentage" | "fixed",
        discount_value: Number.parseFloat(formData.get("discount_value") as string),
        min_amount: formData.get("min_amount") ? Number.parseFloat(formData.get("min_amount") as string) : undefined,
        min_quantity: formData.get("min_quantity")
          ? Number.parseInt(formData.get("min_quantity") as string)
          : undefined,
        valid_from: new Date(formData.get("valid_from") as string),
        valid_until: new Date(formData.get("valid_until") as string),
        products: selected,
      }

      if (promotion) {
        await updatePromotion(promotion.id, data)
      } else {
        await createPromotion(data)
      }

      router.push("/dashboard/promotions")
    } catch (error) {
      console.error("Error saving promotion:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{promotion ? "Edit Promotion" : "Create Promotion"}</CardTitle>
        <CardDescription>Set up a new promotional campaign</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Promotion Name *</Label>
              <Input id="name" name="name" defaultValue={promotion?.name} required />
            </div>
            <div>
              <Label htmlFor="discount_type">Discount Type *</Label>
              <Select name="discount_type" defaultValue={promotion?.discount_type || "percentage"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (%)</SelectItem>
                  <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={promotion?.description} rows={3} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="discount_value">Discount Value *</Label>
              <Input
                id="discount_value"
                name="discount_value"
                type="number"
                step="0.01"
                defaultValue={promotion?.discount_value}
                required
              />
            </div>
            <div>
              <Label htmlFor="min_amount">Minimum Amount (Optional)</Label>
              <Input id="min_amount" name="min_amount" type="number" step="0.01" defaultValue={promotion?.min_amount} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="valid_from">Valid From *</Label>
              <Input
                id="valid_from"
                name="valid_from"
                type="date"
                defaultValue={promotion?.valid_from?.split("T")[0]}
                required
              />
            </div>
            <div>
              <Label htmlFor="valid_until">Valid Until *</Label>
              <Input
                id="valid_until"
                name="valid_until"
                type="date"
                defaultValue={promotion?.valid_until?.split("T")[0]}
                required
              />
            </div>
          </div>

          <div>
            <Label>Select Products *</Label>
            <div className="border rounded-lg p-4 space-y-2 max-h-64 overflow-y-auto">
              {products.map((product) => (
                <div key={product.id} className="flex items-center">
                  <Checkbox
                    id={product.id}
                    checked={selected.includes(product.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelected([...selected, product.id])
                      } else {
                        setSelected(selected.filter((id) => id !== product.id))
                      }
                    }}
                  />
                  <Label htmlFor={product.id} className="ml-2 cursor-pointer">
                    {product.name}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Promotion"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
