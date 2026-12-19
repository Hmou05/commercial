"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Product, Tax } from "@/lib/types"
import { createProduct, updateProduct } from "./actions"

interface ProductFormProps {
  product: Product | null
  taxes: Tax[]
  categories: Array<{ id: number; name: string }>
  onSuccess: () => void
}

import { useEffect } from "react"

export function ProductForm({ product, taxes, categories, onSuccess }: ProductFormProps) {
  const [loading, setLoading] = useState(false)

  // Form Logic State
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(product?.category_id?.toString() || undefined)
  const [selectedTaxId, setSelectedTaxId] = useState<string | undefined>(product?.tax_id?.toString() || undefined)
  const [pricingMethod, setPricingMethod] = useState<string>(product?.pricing || "fixed")

  // Price States for Calculation
  const [buyPriceTw, setBuyPriceTw] = useState<string>(product?.buy_price_ttc?.toString() || "")
  const [buyPriceHt, setBuyPriceHt] = useState<string>(product?.buy_price_ht?.toString() || "")

  // Initialize sellPrice based on pricing method (percentage or fixed value)
  const initialSellPrice = product?.pricing === "percentage"
    ? product?.percentage?.toString()
    : product?.sell_price?.toString()
  const [sellPrice, setSellPrice] = useState<string>(initialSellPrice || "")

  // Filter out Service category for Product Form
  const productCategories = categories.filter(c => c.name !== "Service")

  // Auto-calculate logic (fix tax rate finding since IDs are strings in state but numbers in checks)
  const getTaxRate = (taxIdString?: string) => {
    if (!taxIdString) return 0
    // tax.id is number, so we compare with converted string
    const tax = taxes.find(t => t.id.toString() === taxIdString)
    return tax ? tax.rate : 0
  }

  const handleBuyPriceHtChange = (val: string) => {
    setBuyPriceHt(val)
    if (!val) return

    const tax = getTaxRate(selectedTaxId)
    const ht = parseFloat(val)
    const ttc = ht * (1 + tax / 100)
    setBuyPriceTw(ttc.toFixed(2))
  }

  const handleBuyPriceTwChange = (val: string) => {
    setBuyPriceTw(val)
    if (!val) return

    const tax = getTaxRate(selectedTaxId)
    const ttc = parseFloat(val)
    const ht = ttc / (1 + tax / 100)
    setBuyPriceHt(ht.toFixed(2))
  }

  // Effect to recalculate if tax changes
  useEffect(() => {
    if (buyPriceHt) {
      handleBuyPriceHtChange(buyPriceHt)
    }
  }, [selectedTaxId])

  async function handleSubmit(formData: FormData) {
    // Reject oversized images client-side; anything beyond the server action's
    // bodySizeLimit would kill the request with a 413 before this handler runs
    const imageFile = formData.get("image") as File | null
    if (imageFile && imageFile.size > 0 && imageFile.size > 5 * 1024 * 1024) {
      toast.error("The image is too large (max 5 MB). Please choose a smaller image.")
      return
    }

    setLoading(true)

    // Enforce calculated values
    formData.set('buy_price_ht', buyPriceHt)
    formData.set('buy_price_ttc', buyPriceTw)

    const result = product ? await updateProduct(product.id, formData) : await createProduct(formData)

    if (result.success) {
      toast.success(product ? "Product updated successfully" : "Product created successfully")
      onSuccess()
    } else {
      toast.error(result.error || "An error occurred")
    }

    setLoading(false)
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input id="name" name="name" defaultValue={product?.name} required />
        </div>

        <div className="col-span-2 space-y-2">
          <Label htmlFor="image">Product Image</Label>
          <Input id="image" name="image" type="file" accept="image/*" />
          {product?.image_data && (
            <div className="text-sm text-muted-foreground">Current image will be replaced if you upload a new one</div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="category_id">Category *</Label>
          <Select
            name="category_id"
            defaultValue={selectedCategoryId}
            onValueChange={setSelectedCategoryId}
            required
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {productCategories.map((category) => (
                <SelectItem key={category.id} value={category.id.toString()}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tax_id">Tax *</Label>
          <Select
            name="tax_id"
            defaultValue={selectedTaxId}
            onValueChange={setSelectedTaxId}
            required
          >
            <SelectTrigger>
              <SelectValue placeholder="Select tax" />
            </SelectTrigger>
            <SelectContent>
              {taxes.map((tax) => (
                <SelectItem key={tax.id} value={tax.id.toString()}>
                  {tax.rate}%
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="buy_price_ht">Buy Price (HT) *</Label>
          <Input
            id="buy_price_ht"
            name="buy_price_ht"
            type="number"
            step="0.01"
            min="0"
            value={buyPriceHt}
            onChange={(e) => handleBuyPriceHtChange(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="buy_price_ttc">Buy Price (TTC) *</Label>
          <Input
            id="buy_price_ttc"
            name="buy_price_ttc"
            type="number"
            step="0.01"
            min="0"
            value={buyPriceTw}
            onChange={(e) => handleBuyPriceTwChange(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pricing">Pricing Method *</Label>
          <Select
            name="pricing"
            defaultValue={pricingMethod}
            onValueChange={setPricingMethod}
            required
          >
            <SelectTrigger>
              <SelectValue placeholder="Select pricing method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fixed">Fixed Amount</SelectItem>
              <SelectItem value="percentage">Percentage (+%)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sell_price">
            {pricingMethod === "percentage" ? "Margin Percentage (%)" : "Sell Price (TTC)"} *
          </Label>
          <Input
            id="sell_price"
            name={pricingMethod === "percentage" ? "percentage" : "sell_price"}
            type="number"
            step="0.01"
            min="0"
            value={sellPrice}
            onChange={(e) => setSellPrice(e.target.value)}
            required
          />
        </div>

        {pricingMethod === "percentage" && (
          <div className="space-y-2">
            <Label>Calculated Sell Price</Label>
            <Input
              disabled
              value={buyPriceTw && sellPrice ? (parseFloat(buyPriceTw) * (1 + parseFloat(sellPrice) / 100)).toFixed(2) : "0.00"}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="stock_alert">Stock Alert Level</Label>
          <Input
            id="stock_alert"
            name="stock_alert"
            type="number"
            min="0"
            defaultValue={product?.stock_alert || 0}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : product ? "Update Product" : "Create Product"}
        </Button>
      </div>
    </form>
  )
}
