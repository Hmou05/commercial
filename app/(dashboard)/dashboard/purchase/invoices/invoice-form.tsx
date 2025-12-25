"use client"

import React, { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Supplier, Product } from "@/lib/types"
import { createSupplierInvoice, createSupplierInvoiceFromDN } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { formatCurrency } from "@/lib/utils"

interface DeliveryNote {
  id: string
  delivery_note_number: number
  supplier_id: string
  date: string
  total_ttc: number
  products: any[]
}

interface SupplierInvoiceFormProps {
  suppliers: Supplier[]
  products: (Product & { tax_rate: number })[]
  deliveryNotes?: DeliveryNote[]
  warehouses: any[]
}

export function SupplierInvoiceForm({ suppliers, products, deliveryNotes = [], warehouses }: SupplierInvoiceFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState("")
  const [mode, setMode] = useState<"manual" | "from_dn">("manual")
  const [selectedDNs, setSelectedDNs] = useState<string[]>([])
  const [warehouseId, setWarehouseId] = useState("")

  // Calculate products with stock for the selected warehouse
  const productsWithStock = useMemo(() => {
    return products.map(p => ({
      ...p,
      stock: (p as any).warehouse_stocks?.find((ws: any) => ws.warehouse_id === warehouseId)?.qty || 0
    }))
  }, [products, warehouseId])

  const { lines, addLine, updateLine, selectProduct, removeLine, totalAmount, totals, isValid, getSubmitData } = useLineItems({
    products: productsWithStock,
    priceField: "buy_price_ht",
  })

  const totalHt = totals.totalHt
  const totalTtc = totals.totalTtc

  // Filter delivery notes by selected supplier
  const availableDNs = deliveryNotes.filter(dn => dn.supplier_id === supplierId)

  const selectedDNsTotal = availableDNs
    .filter(dn => selectedDNs.includes(dn.id))
    .reduce((sum, dn) => sum + Number(dn.total_ttc), 0)

  // Get aggregated products from selected DNs
  const selectedDNsProducts = availableDNs
    .filter(dn => selectedDNs.includes(dn.id))
    .flatMap(dn =>
      (dn.products || []).map((prod: any) => ({
        ...prod,
        dn_number: dn.delivery_note_number,
        dn_date: dn.date
      }))
    )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!supplierId) {
      toast.error("Please select a supplier")
      return
    }

    setLoading(true)

    let result

    if (mode === "manual") {
      if (!isValid) {
        toast.error("Please add at least one line item")
        setLoading(false)
        return
      }

      result = await createSupplierInvoice({
        supplier_id: supplierId,
        warehouse_id: warehouseId,
        lines: getSubmitData().map(line => ({
          product_id: line.product_id,
          qte: line.qte,
          price: line.price,
          net_amount: line.net_amount,
          tax_amount: line.tax_amount,
          total_amount: line.total_amount,
          order_no: line.order_no,
        })),
      })
    } else {
      if (selectedDNs.length === 0) {
        toast.error("Please select at least one delivery note")
        setLoading(false)
        return
      }

      result = await createSupplierInvoiceFromDN(selectedDNs, warehouseId)
    }

    if (result.success) {
      toast.success("Invoice created successfully")
      router.push("/dashboard/purchase/invoices")
    } else {
      toast.error(result.error || "Failed to create invoice")
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Supplier</Label>
              <Select value={supplierId} onValueChange={(val) => {
                setSupplierId(val)
                setSelectedDNs([]) // Reset selection when supplier changes
              }} required disabled={mode === "from_dn" && selectedDNs.length > 0}>
                <SelectTrigger>
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Warehouse (Required for direct stock update)</Label>
              <Select value={warehouseId} onValueChange={setWarehouseId} required={mode === "manual"}>
                <SelectTrigger>
                  <SelectValue placeholder="Select warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="space-y-6">
        <TabsList>
          <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          <TabsTrigger value="from_dn">From Delivery Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-6">
          <LineItemsTable
            products={productsWithStock}
            lines={lines}
            totalAmount={totalAmount}
            onAddLine={addLine}
            onUpdateLine={updateLine}
            onSelectProduct={selectProduct}
            onRemoveLine={removeLine}
          />

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-end gap-2">
                <div className="flex justify-between w-64 text-sm">
                  <span className="text-muted-foreground">Total HT:</span>
                  <span>{totalHt.toFixed(2)} MAD</span>
                </div>
                <div className="flex justify-between w-64 text-sm">
                  <span className="text-muted-foreground">TVA:</span>
                  <span>{(totalTtc - totalHt).toFixed(2)} MAD</span>
                </div>
                <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalTtc.toFixed(2)} MAD</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="from_dn">
          <Card>
            <CardHeader>
              <CardTitle>Select Delivery Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {!supplierId ? (
                <div className="text-center py-8 text-muted-foreground">
                  Please select a supplier to see available delivery notes
                </div>
              ) : availableDNs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No pending delivery notes found for this supplier
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="border rounded-md divide-y max-h-60 overflow-y-auto">
                    {availableDNs.map((dn) => (
                      <div key={dn.id} className="flex items-center p-4 hover:bg-muted/50 transition-colors">
                        <Checkbox
                          checked={selectedDNs.includes(dn.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedDNs([...selectedDNs, dn.id])
                            } else {
                              setSelectedDNs(selectedDNs.filter(id => id !== dn.id))
                            }
                          }}
                        />
                        <div className="ml-4 flex-1 grid grid-cols-3 gap-4">
                          <div>
                            <p className="font-medium">DN #{dn.delivery_note_number}</p>
                            <p className="text-sm text-muted-foreground">{new Date(dn.date).toLocaleDateString()}</p>
                          </div>
                          <div className="text-right col-span-2">
                            <p className="font-medium">{formatCurrency(dn.total_ttc)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
                      <span>Selection Total:</span>
                      <span>{formatCurrency(selectedDNsTotal)}</span>
                    </div>
                  </div>

                  {selectedDNs.length > 0 && (
                    <div className="mt-8 border rounded-lg overflow-hidden">
                      <div className="bg-muted px-4 py-2 border-b font-medium text-sm">
                        Products to be Invoiced (Read-only)
                      </div>
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left py-2 px-4 font-medium">DN #</th>
                            <th className="text-left py-2 px-4 font-medium">Date</th>
                            <th className="text-left py-2 px-4 font-medium">Product</th>
                            <th className="text-right py-2 px-4 font-medium">Qty</th>
                            <th className="text-right py-2 px-4 font-medium">Price</th>
                            <th className="text-right py-2 px-4 font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {selectedDNsProducts.map((prod, idx) => (
                            <tr key={`${prod.id}-${idx}`}>
                              <td className="py-2 px-4">{prod.dn_number}</td>
                              <td className="py-2 px-4">{new Date(prod.dn_date).toLocaleDateString()}</td>
                              <td className="py-2 px-4">{prod.product_name}</td>
                              <td className="text-right py-2 px-4">{prod.qty}</td>
                              <td className="text-right py-2 px-4">{formatCurrency(prod.price)}</td>
                              <td className="text-right py-2 px-4 font-medium">{formatCurrency(prod.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Invoice"}
        </Button>
      </div>
    </form>
  )
}
