"use client"

import React, { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Supplier, Product } from "@/lib/types"
import { createSupplierDeliveryNote, updateSupplierDeliveryNote } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface SupplierDeliveryNoteFormProps {
  suppliers: Supplier[]
  products: (Product & { tax_rate: number })[]
  warehouses: { id: number; name: string }[]
  initialData?: any
}

export function SupplierDeliveryNoteForm({ suppliers, products, warehouses, initialData }: SupplierDeliveryNoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState<number | "">(initialData?.supplier_id || "")
  const [warehouseId, setWarehouseId] = useState<number | "">(initialData?.warehouse_id || "")
  const [deliveryNoteId, setDeliveryNoteId] = useState(initialData?.delivery_note_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.date ? new Date(initialData.date) : new Date())
  const [fraudAlertOpen, setFraudAlertOpen] = useState(false)
  const [fraudMessage, setFraudMessage] = useState("")

  // Calculate products with stock for the selected warehouse
  const productsWithStock = useMemo(() => {
    return products.map(p => ({
      ...p,
      stock: (p as any).warehouse_stocks?.find((ws: any) => ws.warehouse_id === warehouseId)?.qty || 0
    }))
  }, [products, warehouseId])

  const { lines, addLine, updateLine, selectProduct, removeLine, moveLine, totalAmount, totals, isValid, getSubmitData } = useLineItems({
    products: productsWithStock,
    priceField: "buy_price_ht",
    initialLines: initialData?.items?.map((item: any) => {
      const product = products.find(p => p.id === item.product_id)
      const taxRate = product?.tax_rate || 0
      const qty = Number(item.qty) || 0
      const price = Number(item.price) || 0
      return {
        id: item.id || Math.random(),
        product_id: item.product_id,
        product_name: product?.name || "",
        qte: qty,
        price: price,
        tax_rate: taxRate,
        net_amount: qty * price,
        tax_amount: (qty * price * taxRate) / 100,
        total_amount: (qty * price) * (1 + taxRate / 100),
        order_no: item.order_no,
      }
    }) || []
  })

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

    // Fraud detection: check for duplicated products with different prices
    const submitData = getSubmitData()
    const productPrices = new Map<number, number>()
    let fraudDetected = false

    for (const line of submitData) {
      const productId = Number(line.product_id)
      if (productPrices.has(productId)) {
        if (productPrices.get(productId) !== line.price) {
          fraudDetected = true
          break
        }
      } else {
        productPrices.set(productId, line.price)
      }
    }

    if (fraudDetected) {
      setFraudMessage("Détection de fraude : un produit a des prix différents dans le même bon de réception. Veuillez les uniformiser.")
      setFraudAlertOpen(true)
      return
    }

    setLoading(true)

    const result = initialData?.id
      ? await updateSupplierDeliveryNote(Number(initialData.id), {
        supplier_id: Number(supplierId),
        delivery_note_id: deliveryNoteId,
        warehouse_id: Number(warehouseId),
        lines: getSubmitData().map(line => ({ ...line, product_id: Number(line.product_id) })),
      })
      : await createSupplierDeliveryNote({
        supplier_id: Number(supplierId),
        delivery_note_id: deliveryNoteId,
        warehouse_id: Number(warehouseId),
        lines: getSubmitData().map(line => ({ ...line, product_id: Number(line.product_id) })),
      })

    if (result.success) {
      toast.success(initialData ? "Bon de livraison mis à jour avec succès" : "Bon de livraison créé avec succès")
      router.push("/dashboard/purchase/delivery-notes")
    } else {
      toast.error(result.error || "Échec de l'enregistrement du bon de livraison")
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{initialData ? "Modifier le Bon de Réception Fournisseur" : "Détails du Bon de Réception Fournisseur"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <Label>N° BL Fournisseur</Label>
              <Input
                placeholder="Ex: BL-2023-001"
                value={deliveryNoteId}
                onChange={(e) => setDeliveryNoteId(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Date de Réception</Label>
              <DatePicker
                date={date}
                setDate={setDate}
              />
            </div>
            <div className="space-y-2">
              <Label>Entrepôt</Label>
              <Select value={warehouseId?.toString()} onValueChange={(v) => setWarehouseId(v ? Number(v) : "")} required>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un entrepôt" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((warehouse) => (
                    <SelectItem key={warehouse.id} value={warehouse.id.toString()}>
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
        products={productsWithStock}
        lines={lines}
        totalAmount={totalAmount}
        onAddLine={addLine}
        onUpdateLine={updateLine}
        onSelectProduct={selectProduct}
        onRemoveLine={removeLine}
        onMoveLine={moveLine}
        emptyMessage="Aucun article ajouté"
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

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (initialData ? "Mise à jour..." : "Création...") : (initialData ? "Modifier le Bon de Réception" : "Créer le Bon de Réception")}
        </Button>
      </div>

      <AlertDialog open={fraudAlertOpen} onOpenChange={setFraudAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">Alerte de Fraude Potentielle</AlertDialogTitle>
            <AlertDialogDescription>
              {fraudMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setFraudAlertOpen(false)}>Compris</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
