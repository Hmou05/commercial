"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Customer, Product } from "@/lib/types"
import { createDeliveryNote, updateDeliveryNote } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"

interface DeliveryNoteFormProps {
  customers: Customer[]
  products: (Product & { tax_rate: number })[]
  warehouses: Array<{ id: string; name: string }>
  initialData?: any
}

export function DeliveryNoteForm({ customers, products, warehouses, initialData }: DeliveryNoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState(initialData?.customer_id || "")
  const [warehouseId, setWarehouseId] = useState(initialData?.warehouse_id || "")

  const { lines, addLine, updateLine, selectProduct, removeLine, totalAmount, isValid, getSubmitData } = useLineItems({
    products,
    initialLines: initialData?.items?.map((item: any) => ({
      id: crypto.randomUUID(),
      product_id: item.product_id,
      product_name: products.find(p => p.id === item.product_id)?.name || "",
      qte: item.qty,
      price: item.price,
      total_amount: item.total,
      order_no: item.order_no,
      tax_rate: products.find(p => p.id === item.product_id)?.tax_rate || 20,
      // Calculate tax and net using product tax rate
      net_amount: item.total / (1 + (products.find(p => p.id === item.product_id)?.tax_rate || 20) / 100),
      tax_amount: item.total - (item.total / (1 + (products.find(p => p.id === item.product_id)?.tax_rate || 20) / 100)),
    }))
  })

  const handleUpdateLine = (id: string, updates: any) => {
    if (updates.qte !== undefined) {
      const line = lines.find(l => l.id === id)
      if (line && line.product_id) {
        const product = products.find(p => p.id === line.product_id)
        if (product && product.stock !== undefined && updates.qte > product.stock) {
          toast.warning(`Quantity (${updates.qte}) exceeds current stock (${product.stock}) for ${product.name}`, {
            duration: 4000,
          })
        }
      }
    }
    updateLine(id, updates)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!customerId) {
      toast.error("Please select a customer")
      return
    }

    if (!warehouseId) {
      toast.error("Please select a warehouse")
      return
    }

    if (!isValid) {
      toast.error("Please add valid products")
      return
    }

    setLoading(true)

    const result = (initialData && initialData.id)
      ? await updateDeliveryNote(initialData.id, {
        customer_id: customerId,
        warehouse_id: warehouseId,
        lines: getSubmitData(),
      })
      : await createDeliveryNote({
        customer_id: customerId,
        warehouse_id: warehouseId,
        lines: getSubmitData(),
        // Pass source quotes if this is an import
        sourceQuoteIds: initialData?.sourceQuoteIds
      })

    if (result.success) {
      toast.success(initialData ? "Delivery note updated successfully" : "Delivery note created successfully")
      router.push("/dashboard/sales/delivery-notes")
    } else {
      toast.error(result.error || "Failed to create delivery note")
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{initialData ? `Edit Delivery Note - ${initialData.delivery_note_number}` : "New Delivery Note"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Customer</Label>
              <Select value={customerId} onValueChange={setCustomerId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Warehouse</Label>
              <Select value={warehouseId} onValueChange={setWarehouseId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((warehouse) => (
                    <SelectItem key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <LineItemsTable
        products={products}
        lines={lines}
        totalAmount={totalAmount}
        onAddLine={addLine}
        onUpdateLine={handleUpdateLine}
        onSelectProduct={selectProduct}
        onRemoveLine={removeLine}
      />

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (initialData ? "Updating..." : "Creating...") : (initialData ? "Update Delivery Note" : "Create Delivery Note")}
        </Button>
      </div>
    </form>
  )
}
