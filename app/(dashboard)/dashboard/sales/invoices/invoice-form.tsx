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
import { createInvoice } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"

interface InvoiceFormProps {
  customers: Customer[]
  products: (Product & { tax_rate: number })[]
  initialData?: any
}

export function InvoiceForm({ customers, products, initialData }: InvoiceFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState(initialData?.customer_id || "")

  const { lines, addLine, updateLine, selectProduct, removeLine, totalAmount, isValid, getSubmitData } = useLineItems({
    products,
    initialLines: initialData?.items?.map((item: any) => ({
      id: crypto.randomUUID(),
      product_id: item.product_id,
      product_name: products.find(p => p.id === item.product_id)?.name || "",
      qte: item.qty || 0,
      price: item.price || 0,
      total_amount: item.total || 0,
      order_no: item.order_no || 0,
      tax_rate: products.find(p => p.id === item.product_id)?.tax_rate || 20,
      // Calculate net and tax using product tax rate
      net_amount: (item.total || 0) / (1 + (products.find(p => p.id === item.product_id)?.tax_rate || 20) / 100),
      tax_amount: (item.total || 0) - ((item.total || 0) / (1 + (products.find(p => p.id === item.product_id)?.tax_rate || 20) / 100)),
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

    if (!isValid) {
      toast.error("Please add valid products")
      return
    }

    setLoading(true)

    const result = await createInvoice({
      customer_id: customerId,
      lines: getSubmitData(),
      sourceDeliveryNoteIds: initialData?.sourceDeliveryNoteIds,
    })

    if (result.success) {
      toast.success("Invoice created successfully")
      router.push("/dashboard/sales/invoices")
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
          <div className="max-w-sm space-y-2">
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
          {loading ? "Creating..." : "Create Invoice"}
        </Button>
      </div>
    </form>
  )
}
