"use client"

import React, { useState, useMemo } from "react"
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

  // Calculate products with stock for the selected warehouse
  const productsWithStock = useMemo(() => {
    return products.map(p => ({
      ...p,
      stock: (p as any).warehouse_stocks?.find((ws: any) => ws.warehouse_id === warehouseId)?.qty || 0
    }))
  }, [products, warehouseId])

  const { lines, addLine, updateLine, selectProduct, removeLine, moveLine, totalAmount, isValid, getSubmitData } = useLineItems({
    products: productsWithStock,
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


  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!customerId) {
      toast.error("Veuillez sélectionner un client")
      return
    }

    if (!warehouseId) {
      toast.error("Veuillez sélectionner un entrepôt")
      return
    }

    if (!isValid) {
      toast.error("Veuillez ajouter des articles valides")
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
      toast.success(initialData ? "Bon de livraison mis à jour avec succès" : "Bon de livraison créé avec succès")
      router.push("/dashboard/sales/delivery-notes")
    } else {
      toast.error(result.error || "Échec de la création du bon de livraison")
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{initialData ? `Modifier le Bon de Livraison - ${initialData.delivery_note_number}` : "Nouveau Bon de Livraison"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Client</Label>
              <Select value={customerId} onValueChange={setCustomerId} required>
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
        isSales={true}
        emptyMessage="Aucun article ajouté"
      />

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (initialData ? "Mise à jour..." : "Création...") : (initialData ? "Modifier le Bon de Livraison" : "Créer le Bon de Livraison")}
        </Button>
      </div>
    </form>
  )
}
