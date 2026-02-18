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
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface DeliveryNoteFormProps {
  customers: Customer[]
  products: (Product & { tax_rate: number })[]
  warehouses: Array<{ id: number; name: string }>
  initialData?: any
}

export function DeliveryNoteForm({ customers, products, warehouses, initialData }: DeliveryNoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState<number | "">(initialData?.customer_id || "")
  const [warehouseId, setWarehouseId] = useState<number | "">(initialData?.warehouse_id || "")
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

  const { lines, addLine, updateLine, selectProduct, removeLine, moveLine, totalAmount, isValid, getSubmitData } = useLineItems({
    products: productsWithStock,
    initialLines: initialData?.items?.map((item: any) => ({
      id: Math.random(),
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
      setFraudMessage("Détection de fraude : un produit a des prix différents dans le même bon de livraison. Veuillez les uniformiser.")
      setFraudAlertOpen(true)
      return
    }

    setLoading(true)

    const result = (initialData && initialData.id)
      ? await updateDeliveryNote(Number(initialData.id), {
        customer_id: Number(customerId),
        warehouse_id: Number(warehouseId),
        date: date?.toISOString(),
        lines: getSubmitData().map(line => ({
          ...line,
          product_id: Number(line.product_id)
        })),
      })
      : await createDeliveryNote({
        customer_id: Number(customerId),
        warehouse_id: Number(warehouseId),
        date: date?.toISOString(),
        lines: getSubmitData().map(line => ({
          ...line,
          product_id: Number(line.product_id)
        })),
        // Pass source quotes if this is an import
        sourceQuoteIds: initialData?.sourceQuoteIds?.map((id: any) => Number(id))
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <Label>Date de Livraison</Label>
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
