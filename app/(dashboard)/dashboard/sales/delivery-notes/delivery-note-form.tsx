"use client"

import React, { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Customer, Product } from "@/lib/types"
import { createDeliveryNote, updateDeliveryNote } from "./actions"
import { getCustomerProductPrices, updateCustomerProductPrices } from "../invoices/actions"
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
  warehouses: Array<{ id: string; name: string }>
  initialData?: any
  // Focus mode / project context: preselected party and fixed project.
  defaultCustomerId?: string | null
  project?: { id: string; title: string; customer_id: string } | null
}

export function DeliveryNoteForm({ customers, products, warehouses, initialData, defaultCustomerId, project }: DeliveryNoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState<string | "">(project?.customer_id || initialData?.customer_id || defaultCustomerId || "")
  const [warehouseId, setWarehouseId] = useState<string | "">(initialData?.warehouse_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.date ? new Date(initialData.date) : new Date())
  const [customerPrices, setCustomerPrices] = useState<Record<string, number>>({})

  // Fetch customer product prices when customer changes
  const fetchPrices = async () => {
    if (customerId) {
      await getCustomerProductPrices(customerId).then(setCustomerPrices)
    } else {
      setCustomerPrices({})
    }
  }

  useEffect(() => {
    fetchPrices()
  }, [customerId])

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

    setLoading(true)

    const result = (initialData && initialData.id)
      ? await updateDeliveryNote(initialData.id, {
        customer_id: customerId,
        warehouse_id: warehouseId,
        date: date?.toISOString(),
        lines: getSubmitData().map(line => ({
          ...line,
          product_id: line.product_id
        })),
      })
      : await createDeliveryNote({
        customer_id: customerId,
        warehouse_id: warehouseId,
        project_id: project?.id ?? null,
        date: date?.toISOString(),
        lines: getSubmitData().map(line => ({
          ...line,
          product_id: line.product_id
        })),
        // Pass source quotes if this is an import
        sourceQuoteIds: initialData?.sourceQuoteIds?.map((id: any) => String(id))
      })

    if (result.success) {
      try {
        setLoading(false)
        if (customerId && !initialData) {
          await updateCustomerProductPrices(
            customerId,
            getSubmitData().map((l) => ({ product_id: l.product_id, price: Number(l.price) })),
          )
        }
      } finally {
        toast.success(initialData ? "Bon de livraison mis à jour avec succès" : "Bon de livraison créé avec succès")
        router.push("/dashboard/sales/delivery-notes")
      }
    } else {
      toast.error(result.error || "Échec de la création du bon de livraison")
    }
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
                disabled={!!project}
              />
            </div>
            {project && (
              <div className="space-y-2">
                <Label>Projet</Label>
                <div className="flex h-10 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm">
                  <span className="truncate font-medium">{project.title}</span>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Date de Livraison</Label>
              <DatePicker
                date={date}
                setDate={setDate}
              />
            </div>
            <div className="space-y-2">
              <Label>Entrepôt</Label>
              <Select value={warehouseId || undefined} onValueChange={(v) => setWarehouseId(v || "")} required>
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
        customerPrices={customerPrices}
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
