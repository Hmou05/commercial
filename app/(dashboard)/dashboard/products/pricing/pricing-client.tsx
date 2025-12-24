"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Save, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { getAllTariffs, saveProductPrices } from "@/lib/pricing-service"

interface Tariff {
  id: string
  name: string
  description: string
  isActive: boolean
}

interface ProductPrice {
  tariffName: string
  price: number
  validFrom: string
  validUntil?: string
}

export function PricingManagementClient() {
  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [selectedProduct, setSelectedProduct] = useState<string>("")
  const [prices, setPrices] = useState<ProductPrice[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadTariffs()
    loadProducts()
  }, [])

  async function loadTariffs() {
    const data = await getAllTariffs()
    setTariffs(data as Tariff[])
  }

  async function loadProducts() {
    const response = await fetch("/api/products")
    const data = await response.json()
    setProducts(data.data || [])
  }

  async function loadProductPrices(productId: string) {
    const response = await fetch(`/api/products/${productId}/prices`)
    const data = await response.json()
    if (data.success) {
      setPrices(data.data || [])
    }
  }

  function addPrice() {
    setPrices([
      ...prices,
      {
        tariffName: tariffs[0]?.name || "",
        price: 0,
        validFrom: new Date().toISOString().split("T")[0],
      },
    ])
  }

  function removePrice(index: number) {
    setPrices(prices.filter((_, i) => i !== index))
  }

  function updatePrice(index: number, field: keyof ProductPrice, value: any) {
    const newPrices = [...prices]
    newPrices[index] = { ...newPrices[index], [field]: value }
    setPrices(newPrices)
  }

  async function handleSave() {
    if (!selectedProduct) {
      toast.error("Please select a product")
      return
    }

    setLoading(true)
    const result = await saveProductPrices(selectedProduct, prices)

    if (result.success) {
      toast.success("Prices saved successfully")
    } else {
      toast.error(result.error || "Failed to save prices")
    }

    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="product">Select Product</Label>
            <select
              id="product"
              className="w-full rounded-md border border-input bg-background px-3 py-2"
              value={selectedProduct}
              onChange={(e) => {
                setSelectedProduct(e.target.value)
                if (e.target.value) loadProductPrices(e.target.value)
              }}
            >
              <option value="">-- Select Product --</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <>
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Tariff Prices</h3>
                <Button onClick={addPrice} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Price
                </Button>
              </div>

              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tariff</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Valid From</TableHead>
                      <TableHead>Valid Until</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                          No prices configured
                        </TableCell>
                      </TableRow>
                    ) : (
                      prices.map((price, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <select
                              className="w-full rounded-md border border-input bg-background px-2 py-1"
                              value={price.tariffName}
                              onChange={(e) => updatePrice(index, "tariffName", e.target.value)}
                            >
                              {tariffs.map((tariff) => (
                                <option key={tariff.id} value={tariff.name}>
                                  {tariff.name}
                                </option>
                              ))}
                            </select>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              step="0.01"
                              value={price.price}
                              onChange={(e) => updatePrice(index, "price", Number.parseFloat(e.target.value))}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              value={price.validFrom}
                              onChange={(e) => updatePrice(index, "validFrom", e.target.value)}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              value={price.validUntil || ""}
                              onChange={(e) => updatePrice(index, "validUntil", e.target.value || undefined)}
                            />
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => removePrice(index)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Prices"}
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  )
}
