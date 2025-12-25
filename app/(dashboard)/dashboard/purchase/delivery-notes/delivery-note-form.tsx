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

interface SupplierDeliveryNoteFormProps {
  suppliers: Supplier[]
  products: (Product & { tax_rate: number })[]
  warehouses: { id: string; name: string }[]
  initialData?: any
}

export function SupplierDeliveryNoteForm({ suppliers, products, warehouses, initialData }: SupplierDeliveryNoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState(initialData?.supplier_id || "")
  const [warehouseId, setWarehouseId] = useState(initialData?.warehouse_id || "")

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
        id: item.id || crypto.randomUUID(),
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

    setLoading(true)

    const result = initialData?.id
      ? await updateSupplierDeliveryNote(initialData.id, {
        supplier_id: supplierId,
        warehouse_id: warehouseId,
        lines: getSubmitData(),
      })
      : await createSupplierDeliveryNote({
        supplier_id: supplierId,
        warehouse_id: warehouseId,
        lines: getSubmitData(),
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Fournisseur</Label>
              <Select value={supplierId} onValueChange={setSupplierId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un fournisseur" />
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
              <Label>Entrepôt</Label>
              <Select value={warehouseId} onValueChange={setWarehouseId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un entrepôt" />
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
    </form>
  )
}
