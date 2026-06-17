"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import type { Customer, Product, Quote } from "@/lib/types"
import { createQuote, updateQuote } from "./actions"
import { getCustomerProductPrices } from "../invoices/actions"
import { useLineItems, type LineItem } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface QuoteFormProps {
  customers: Customer[]
  products: (Product & { tax_rate?: number })[]
  initialData?: (Quote & { items?: any[]; tax_id?: number | null; tax_rate?: number }) | null
}

export function QuoteForm({ customers, products, initialData }: QuoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const isEdit = !!initialData

  // Form State
  const [customerId, setCustomerId] = useState<number | "">(initialData?.customer_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.date ? new Date(initialData.date) : new Date())
  const [customerPrices, setCustomerPrices] = useState<Record<number, number>>({})

  // Fetch customer product prices when customer changes
  useEffect(() => {
    if (customerId) {
      getCustomerProductPrices(Number(customerId)).then(setCustomerPrices)
    } else {
      setCustomerPrices({})
    }
  }, [customerId])

  const initialLines: LineItem[] = initialData?.items && initialData.items.length > 0
    ? initialData.items.map((item: any) => {
        const product = products.find((p) => p.id === item.product_id)
        const qty = Number(item.qty ?? 0)
        const price = Number(item.price ?? 0)
        const taxRate = Number((product as any)?.tax_rate ?? item.tax_rate ?? 0)
        const netAmount = qty * price
        const taxAmount = (netAmount * taxRate) / 100
        const totalAmount = netAmount + taxAmount
        return {
          id: Math.random(),
          product_id: Number(item.product_id),
          product_name: product?.name ?? item.product_name ?? "",
          qte: qty,
          price: price,
          tax_rate: taxRate,
          net_amount: netAmount,
          tax_amount: taxAmount,
          total_amount: totalAmount,
        }
      })
    : [{
        id: Math.random(),
        product_id: "" as any,
        product_name: "",
        qte: 1,
        price: 0,
        tax_rate: 0,
        net_amount: 0,
        tax_amount: 0,
        total_amount: 0,
      }]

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
    initialLines,
  })

  function handleAddLine() {
    if (!customerId) {
      toast.error("Please select a customer first")
      return
    }
    addLine()
  }

  // Use totals from hook
  const totalHt = totals.totalHt
  const totalTva = totals.totalTax
  const totalTtc = totals.totalTtc

  function getSubmitData() {
    return lines.map((l, index) => {
      const product = products.find((p) => p.id === Number(l.product_id))
      return {
        order_no: index + 1,
        product_id: Number(l.product_id),
        qte: l.qte,
        price: l.price,
        net_amount: l.net_amount,
        tax_amount: l.tax_amount,
        total_amount: l.total_amount,
        tax_id: (product as any)?.tax_id ?? null,
      }
    })
  }

  async function handleSubmit() {
    if (!customerId) {
      toast.error("Please select a customer")
      return
    }

    if (lines.length === 0) {
      toast.error("Please add at least one line item")
      return
    }

    setLoading(true)

    const result = isEdit
      ? await updateQuote(initialData!.id, {
          customer_id: Number(customerId),
          date: date?.toISOString(),
          lines: getSubmitData(),
        })
      : await createQuote({
          customer_id: Number(customerId),
          date: date?.toISOString(),
          lines: getSubmitData(),
        })

    if (result.success) {
      toast.success(isEdit ? "Quote updated successfully" : "Quote created successfully")
      router.push("/dashboard/sales/quotes")
      router.refresh()
    } else {
      toast.error(result.error || (isEdit ? "Failed to update quote" : "Failed to create quote"))
    }

    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{isEdit ? "Modifier le Devis" : "Détails du Devis"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Client</Label>
                <EntitySearch
                  entities={customers}
                  value={customerId}
                  onSelect={setCustomerId}
                  placeholder="Sélectionner un client"
                />
              </div>
              <div className="space-y-2">
                <Label>Date du Devis</Label>
                <DatePicker
                  date={date}
                  setDate={setDate}
                />
              </div>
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
          customerPrices={customerPrices}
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
            {loading
              ? (isEdit ? "Enregistrement..." : "Création...")
              : (isEdit ? "Enregistrer le Devis" : "Créer le Devis")}
          </Button>
        </div>
      </form>
    </div>
  )
}
