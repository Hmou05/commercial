"use client"

import React, { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Customer, Product } from "@/lib/types"
import { createInvoice, createInvoiceFromDeliveryNote } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { formatCurrency, cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface InvoiceFormProps {
  customers: Customer[]
  products: (Product & { tax_rate: number })[]
  validatedDeliveryNotes?: any[]
  initialData?: any
  warehouses: any[]
}

export function InvoiceForm({ customers, products, validatedDeliveryNotes = [], initialData, warehouses }: InvoiceFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState<number | "">(initialData?.customer_id || "")
  const [warehouseId, setWarehouseId] = useState<number | "">(initialData?.warehouse_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.date ? new Date(initialData.date) : new Date())
  const [mode, setMode] = useState<"manual" | "from_dn">(initialData?.sourceDeliveryNoteIds?.length ? "from_dn" : "manual")
  const [selectedDNs, setSelectedDNs] = useState<number[]>(initialData?.sourceDeliveryNoteIds || [])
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
    initialLines: initialData?.items?.map((item: any) => ({
      id: Math.random(), // Use random number for temporary ID
      product_id: item.product_id,
      product_name: products.find(p => p.id === item.product_id)?.name || "",
      qte: item.qty || 0,
      price: item.price || 0,
      total_amount: item.total || 0,
      order_no: item.order_no || 0,
      tax_rate: products.find(p => p.id === item.product_id)?.tax_rate || 20,
      net_amount: (item.total || 0) / (1 + (products.find(p => p.id === item.product_id)?.tax_rate || 20) / 100),
      tax_amount: (item.total || 0) - ((item.total || 0) / (1 + (products.find(p => p.id === item.product_id)?.tax_rate || 20) / 100)),
    }))
  })

  const totalHt = totals.totalHt

  const availableDNs = validatedDeliveryNotes.filter(dn => dn.customer_id === customerId)

  const selectedDNsTotal = availableDNs
    .filter(dn => selectedDNs.includes(dn.id))
    .reduce((sum, dn) => sum + Number(dn.total_ttc), 0)

  // Get aggregated products from selected DNs
  const selectedDNsProducts = availableDNs
    .filter(dn => selectedDNs.includes(dn.id))
    .flatMap(dn =>
      (dn.products || []).map((prod: any) => ({
        ...prod,
        total: (prod.qty || 0) * (prod.price || 0), // Fix 0.00 error
        dn_number: dn.delivery_note_number,
        dn_date: dn.date
      }))
    )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!customerId) {
      toast.error("Please select a customer")
      return
    }

    setLoading(true)
    let result

    if (mode === "manual") {
      if (!isValid) {
        toast.error("Veuillez ajouter des articles valides")
        setLoading(false)
        return
      }

      // Fraud detection: check for duplicated products with different prices
      const submitData = getSubmitData()
      const productPrices = new Map<string, number>()
      let fraudDetected = false

      for (const line of submitData) {
        if (productPrices.has(line.product_id)) {
          if (productPrices.get(line.product_id) !== line.price) {
            fraudDetected = true
            break
          }
        } else {
          productPrices.set(line.product_id, line.price)
        }
      }

      if (fraudDetected) {
        setFraudMessage("Détection de fraude : un produit a des prix différents dans la même facture. Veuillez les uniformiser.")
        setFraudAlertOpen(true)
        setLoading(false)
        return
      }

      result = await createInvoice({
        customer_id: Number(customerId),
        date: date?.toISOString(),
        warehouse_id: warehouseId ? Number(warehouseId) : undefined,
        lines: submitData.map(line => ({
          product_id: Number(line.product_id),
          qty: line.qte,
          price: line.price,
          total: line.total_amount,
          order_no: line.order_no,
          tax_rate: line.tax_rate,
        })),
      })
    } else {
      if (selectedDNs.length === 0) {
        toast.error("Veuillez sélectionner au moins un bon de livraison")
        setLoading(false)
        return
      }

      // Fraud detection for multi-DN import
      const productPrices = new Map<string, number>()
      let fraudDetected = false

      for (const prod of selectedDNsProducts) {
        if (productPrices.has(prod.product_id)) {
          if (productPrices.get(prod.product_id) !== prod.price) {
            fraudDetected = true
            break
          }
        } else {
          productPrices.set(prod.product_id, prod.price)
        }
      }

      if (fraudDetected) {
        setFraudMessage("Détection de fraude : un produit a des prix différents dans les bons de livraison sélectionnés. Veuillez corriger les BL d'abord.")
        setFraudAlertOpen(true)
        setLoading(false)
        return
      }

      result = await createInvoiceFromDeliveryNote(selectedDNs, undefined, warehouseId, date?.toISOString())
    }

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
          <CardTitle>Détails de la Facture</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Client</Label>
              <EntitySearch
                entities={customers}
                value={customerId}
                onSelect={(val) => {
                  setCustomerId(val)
                  setSelectedDNs([])
                }}
                placeholder="Sélectionner un client"
                disabled={mode === "from_dn" && selectedDNs.length > 0}
              />
            </div>
            <div className="space-y-2">
              <Label>Date de Facturation</Label>
              <DatePicker
                date={date}
                setDate={setDate}
              />
            </div>
            <div className="space-y-2">
              <Label>Entrepôt (Destockage)</Label>
              <Select value={warehouseId?.toString()} onValueChange={(v) => setWarehouseId(v ? Number(v) : "")} required={mode === "manual"}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un entrepôt" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((w: any) => (
                    <SelectItem key={w.id} value={w.id.toString()}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="space-y-6">
        <TabsList className="h-10 w-fit">
          <TabsTrigger value="manual">Saisie Manuelle</TabsTrigger>
          <TabsTrigger value="from_dn">Depuis Bons de Livraison</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-6">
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

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-end gap-2">
                <div className="flex justify-between w-64 text-sm">
                  <span className="text-muted-foreground">Total HT:</span>
                  <span>{totalHt.toLocaleString("en-US", { style: "currency", currency: "MAD" })}</span>
                </div>
                <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalAmount.toLocaleString("en-US", { style: "currency", currency: "MAD" })}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="from_dn">
          <Card>
            <CardHeader>
              <CardTitle>Sélectionner Bons de Livraison</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {!customerId ? (
                <div className="text-center py-8 text-muted-foreground">
                  Veuillez sélectionner un client pour voir les bons de livraison disponibles
                </div>
              ) : availableDNs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Aucun bon de livraison validé trouvé pour ce client
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="border rounded-md divide-y max-h-60 overflow-y-auto">
                    {availableDNs.map((dn) => {
                      const isSelected = selectedDNs.includes(dn.id);
                      return (
                        <div
                          key={dn.id}
                          className={cn(
                            "flex items-center p-4 cursor-pointer transition-colors",
                            isSelected ? "bg-primary/10 hover:bg-primary/15 border-l-4 border-l-primary" : "hover:bg-muted/50"
                          )}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedDNs(selectedDNs.filter(id => id !== dn.id))
                            } else {
                              setSelectedDNs([...selectedDNs, dn.id])
                              if (selectedDNs.length === 0 && !warehouseId && dn.warehouse_id) {
                                setWarehouseId(dn.warehouse_id)
                              }
                            }
                          }}
                        >
                          <div className="flex-1 grid grid-cols-3 gap-4">
                            <div>
                              <p className="font-medium">DN #{dn.delivery_note_number}</p>
                              <p className="text-sm text-muted-foreground">{new Date(dn.date).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right col-span-2">
                              <p className="font-medium">{formatCurrency(dn.total_ttc)}</p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex justify-end pt-2">
                    <div className="flex justify-between w-64 text-lg font-bold border-t pt-2">
                      <span>Total Sélection:</span>
                      <span>{formatCurrency(selectedDNsTotal)}</span>
                    </div>
                  </div>

                  {selectedDNs.length > 0 && (
                    <div className="mt-8 border rounded-lg overflow-hidden">
                      <div className="bg-muted px-4 py-2 border-b font-medium text-sm">
                        Articles à facturer (Lecture seule)
                      </div>
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left py-2 px-4 font-medium">DN #</th>
                            <th className="text-left py-2 px-4 font-medium">Date</th>
                            <th className="text-left py-2 px-4 font-medium">Product</th>
                            <th className="text-right py-2 px-4 font-medium">Qty</th>
                            <th className="text-right py-2 px-4 font-medium">Price</th>
                            <th className="text-right py-2 px-4 font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {selectedDNsProducts.map((prod, idx) => (
                            <tr key={`${prod.id}-${idx}`}>
                              <td className="py-2 px-4">{prod.dn_number}</td>
                              <td className="py-2 px-4">{new Date(prod.dn_date).toLocaleDateString()}</td>
                              <td className="py-2 px-4">{prod.product_name}</td>
                              <td className="text-right py-2 px-4">{prod.qty}</td>
                              <td className="text-right py-2 px-4">{formatCurrency(prod.price)}</td>
                              <td className="text-right py-2 px-4 font-medium">{formatCurrency(prod.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Création..." : "Créer la Facture"}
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
