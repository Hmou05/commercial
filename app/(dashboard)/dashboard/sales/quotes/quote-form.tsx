"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Customer, Product } from "@/lib/types"
import { createQuote } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus } from "lucide-react"

interface QuoteFormProps {
  customers: Customer[]
  products: (Product & { tax_rate?: number })[]
}

export function QuoteForm({ customers, products }: QuoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  // Form State
  const [selectedCustomer, setSelectedCustomer] = useState<string>("")

  const {
    lines,
    addLine,
    updateLine,
    selectProduct,
    removeLine,
    moveLine,
    totals
  } = useLineItems({
    products,
    initialLines: [{
      id: crypto.randomUUID(),
      product_id: "",
      product_name: "",
      qte: 1,
      price: 0,
      tax_rate: 0,
      net_amount: 0,
      tax_amount: 0,
      total_amount: 0,
    }]
  })

  function handleAddLine() {
    if (!selectedCustomer) {
      toast.error("Please select a customer first")
      return
    }
    addLine()
  }

  // Use totals from hook
  const totalHt = totals.totalHt
  const totalTva = totals.totalTax
  const totalTtc = totals.totalTtc

  async function handleSubmit() {
    if (!selectedCustomer) {
      toast.error("Please select a customer")
      return
    }

    if (lines.length === 0) {
      toast.error("Please add at least one line item")
      return
    }

    setLoading(true)

    const result = await createQuote({
      customer_id: selectedCustomer,
      lines: lines.map((l, index) => ({
        order_no: index + 1,
        product_id: l.product_id,
        qte: l.qte,
        price: l.price,
        net_amount: l.net_amount,
        tax_amount: l.tax_amount,
        total_amount: l.total_amount
      }))
    })

    if (result.success) {
      toast.success("Quote created successfully")
      router.push("/dashboard/sales/quotes")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to create quote")
    }

    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Détails du Devis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-sm space-y-2">
              <Label>Client</Label>
              <Select value={selectedCustomer} onValueChange={setSelectedCustomer} required>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un client" />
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
          lines={lines}
          products={products}
          totalAmount={totalHt}
          onAddLine={handleAddLine}
          onUpdateLine={updateLine}
          onSelectProduct={selectProduct}
          onRemoveLine={removeLine}
          onMoveLine={moveLine}
          isSales={false}
          emptyMessage="Aucun article ajouté"
        />

        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-end">
              <div className="w-1/3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total HT:</span>
                  <span className="font-medium">{totalHt.toFixed(2)} MAD</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">TVA:</span>
                  <span className="font-medium">{totalTva.toFixed(2)} MAD</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalTtc.toFixed(2)} MAD</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Création..." : "Créer le Devis"}
          </Button>
        </div>
      </form>
    </div>
  )
}
