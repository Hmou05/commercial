"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createPromotion, updatePromotion } from "./actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarIcon, Loader2, Save, X } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"

export function PromotionForm({ products, promotion }: { products: any[]; promotion?: any }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<number[]>(promotion?.products || [])
  const [validFrom, setValidFrom] = useState<Date | undefined>(
    promotion?.valid_from ? new Date(promotion.valid_from) : undefined
  )
  const [validUntil, setValidUntil] = useState<Date | undefined>(
    promotion?.valid_until ? new Date(promotion.valid_until) : undefined
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validFrom || !validUntil) return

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
        valid_from: validFrom,
        valid_until: validUntil,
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
    <Card className="w-full max-w-4xl mx-auto border-none shadow-xl bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">{promotion ? "Edit Promotion" : "Create Promotion"}</CardTitle>
        <CardDescription>Configure the details for your new promotional campaign.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name">Campaign Name</Label>
              <Input id="name" name="name" defaultValue={promotion?.name} placeholder="e.g., Summer Sale 2024" required className="bg-background/50" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount_type">Discount Type</Label>
              <Select name="discount_type" defaultValue={promotion?.discount_type || "percentage"}>
                <SelectTrigger className="bg-background/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (%)</SelectItem>
                  <SelectItem value="fixed">Fixed Amount</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount_value">Discount Value</Label>
              <Input
                id="discount_value"
                name="discount_value"
                type="number"
                step="0.01"
                defaultValue={promotion?.discount_value}
                required
                className="bg-background/50"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={promotion?.description}
              rows={3}
              className="bg-background/50 resize-none"
              placeholder="Describe the promotion details..."
            />
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Valid From</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal bg-background/50",
                      !validFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {validFrom ? format(validFrom, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={validFrom}
                    onSelect={setValidFrom}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Valid Until</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal bg-background/50",
                      !validUntil && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {validUntil ? format(validUntil, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={validUntil}
                    onSelect={setValidUntil}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="min_amount">Minimum Purchase Amount (Optional)</Label>
              <Input
                id="min_amount"
                name="min_amount"
                type="number"
                step="0.01"
                defaultValue={promotion?.min_amount}
                className="bg-background/50"
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="min_quantity">Minimum Quantity (Optional)</Label>
              <Input
                id="min_quantity"
                name="min_quantity"
                type="number"
                defaultValue={promotion?.min_quantity}
                className="bg-background/50"
                placeholder="0"
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base">Applicable Products</Label>
              <span className="text-sm text-muted-foreground">{selected.length} selected</span>
            </div>
            <Card className="border bg-background/50">
              <ScrollArea className="h-[200px] w-full p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {products.map((product) => (
                    <div key={product.id} className="flex items-start space-x-3 space-y-0 rounded-md border p-4 hover:bg-accent cursor-pointer transition-colors" onClick={() => {
                      if (selected.includes(product.id)) {
                        setSelected(selected.filter((id) => id !== product.id))
                      } else {
                        setSelected([...selected, product.id])
                      }
                    }}>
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
                      <div className="grid gap-1.5 leading-none">
                        <label
                          htmlFor={product.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer pointer-events-none"
                        >
                          {product.name}
                        </label>
                      </div>
                    </div>
                  ))}
                  {products.length === 0 && (
                    <div className="col-span-full text-center text-muted-foreground py-8">
                      No products available
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="min-w-[120px]">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Promotion
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
