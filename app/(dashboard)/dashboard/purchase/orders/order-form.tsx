"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import type { Supplier, Product, PurchaseOrder } from "@/lib/types"
import { createOrder, updateOrder } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/utils"

interface OrderFormProps {
  suppliers: Supplier[]
  products: (Product & { tax_rate: number })[]
  initialData?: PurchaseOrder & { items: any[] }
  // Focus mode: preselected supplier.
  defaultSupplierId?: string | null
}

export function OrderForm({ suppliers, products, initialData, defaultSupplierId }: OrderFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState<string | "">(initialData?.supplier_id || defaultSupplierId || "")
  const [orderId, setOrderId] = useState(initialData?.order_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.date ? new Date(initialData.date) : new Date())
  const [validityDays, setValidityDays] = useState(initialData?.validity_days || 30)
  const [notes, setNotes] = useState(initialData?.notes || "")

  const initialLines = initialData?.items?.map(item => {
    const product = products.find(p => p.id === item.product_id)
    const tax_rate = product?.tax_rate || 0
    return {
      id: item.id || Math.random(),
      product_id: item.product_id,
      product_name: product?.name || "",
      qte: Number(item.qty),
      price: Number(item.price),
      tax_rate: tax_rate,
      net_amount: Number(item.qty) * Number(item.price),
      tax_amount: (Number(item.qty) * Number(item.price) * tax_rate) / 100,
      total_amount: (Number(item.qty) * Number(item.price)) * (1 + tax_rate / 100)
    }
  })

  const { lines, addLine, updateLine, selectProduct, removeLine, moveLine, totalAmount, totals, isValid, getSubmitData } = useLineItems({
    products,
    initialLines,
    priceField: "buy_price_ht"
  })

  // Use totals from hook for purchase documents
  const totalHt = totals.totalHt
  const totalTtc = totals.totalTtc

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!supplierId) {
      toast.error("Veuillez sélectionner un fournisseur")
      return
    }

    if (!isValid) {
      toast.error("Veuillez ajouter des articles valides")
      return
    }

    setLoading(true)

    const data = {
      supplier_id: supplierId,
      order_id: orderId,
      date: date?.toISOString(),
      validity_days: validityDays,
      notes,
      total_ht: totalHt,
      total_ttc: totalTtc,
      lines: getSubmitData().map(line => ({
        ...line,
        product_id: line.product_id
      })),
    }

    const result = initialData
      ? await updateOrder(initialData.id, data)
      : await createOrder(data)

    if (result.success) {
      toast.success(initialData ? "Commande mise à jour avec succès" : "Commande créée avec succès")
      router.push("/dashboard/purchase/orders")
      router.refresh()
    } else {
      toast.error(result.error || "Échec de l'enregistrement de la commande")
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Fournisseur & Logistique</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Fournisseur</Label>
                <EntitySearch
                  entities={suppliers}
                  value={supplierId}
                  onSelect={setSupplierId}
                  placeholder="Sélectionner un fournisseur"
                />
              </div>
              <div className="space-y-2">
                <Label>N° Commande Fournisseur</Label>
                <Input
                  placeholder="Ex: BC-2023-001"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Date de Commande</Label>
                <DatePicker
                  date={date}
                  setDate={setDate}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Infos Supplémentaires</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Validité (Jours)</Label>
              <Input
                type="number"
                value={validityDays}
                onChange={(e) => setValidityDays(Number(e.target.value))}
                min={1}
              />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes internes..."
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <LineItemsTable
        products={products}
        lines={lines}
        totalAmount={totalHt}
        onAddLine={addLine}
        onUpdateLine={updateLine}
        onSelectProduct={selectProduct}
        onRemoveLine={removeLine}
        onMoveLine={moveLine}
        emptyMessage="Aucun article ajouté"
        showTotalFooter={false}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col items-end gap-2">
            <div className="flex justify-between w-64 text-sm">
              <span className="text-muted-foreground">Total HT:</span>
              <span>{totalHt.toFixed(2)}</span>
            </div>
            <div className="flex justify-between w-64 text-sm">
              <span className="text-muted-foreground">TVA:</span>
              <span>{(totalTtc - totalHt).toFixed(2)}</span>
            </div>
            <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
              <span>Total TTC:</span>
              <span>{totalTtc.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Enregistrement..." : initialData ? "Modifier la Commande" : "Créer la Commande"}
        </Button>
      </div>
    </form>
  )
}
