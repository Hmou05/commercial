"use client"

import React, { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StatusBadge, statusToneOf } from "@/components/ui/status-badge"
import { Import, Search } from "lucide-react"
import { toast } from "sonner"
import type { Supplier, Product } from "@/lib/types"
import { createSupplierDeliveryNote, updateSupplierDeliveryNote, getPurchaseOrderLines } from "./actions"
import { useLineItems } from "@/hooks/use-line-items"
import type { LineItem } from "@/hooks/use-line-items"
import { computeLineTotals } from "@/lib/line-items-math"
import { formatCurrency, cn } from "@/lib/utils"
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

// Minimal order row for the import dialog; pages must select exactly these
// columns so the dialog stays light.
export interface ImportableOrder {
  id: string
  order_number: number
  order_id: string
  supplier_id: string
  supplier_name: string
  date: string | Date
  total_ttc: number
  status: string
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  ordered: "CommandÃ©e",
  received: "ReÃ§ue",
}

interface SupplierDeliveryNoteFormProps {
  suppliers: Supplier[]
  products: (Product & { tax_rate: number })[]
  warehouses: { id: string; name: string }[]
  initialData?: any
  // Prefill for a note started from an order (new page ?from_order=) while
  // the form still creates a new note â€” unlike initialData, which means edit.
  prefill?: { supplier_id?: string; items?: { product_id: string; qty: number; price: number; order_no?: number }[] }
  orders?: ImportableOrder[]
  sourceOrderIds?: string[]
  // Focus mode: preselected supplier.
  defaultSupplierId?: string | null
}

export function SupplierDeliveryNoteForm({ suppliers, products, warehouses, initialData, prefill, orders, sourceOrderIds, defaultSupplierId }: SupplierDeliveryNoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState<string | "">(initialData?.supplier_id || prefill?.supplier_id || defaultSupplierId || "")
  const [warehouseId, setWarehouseId] = useState<string | "">(initialData?.warehouse_id || "")
  const [deliveryNoteId, setDeliveryNoteId] = useState(initialData?.delivery_note_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.date ? new Date(initialData.date) : new Date())

  // Import from purchase orders: source ids start with the orders already
  // linked to a saved note so a plain edit never drops the links.
  const [importOpen, setImportOpen] = useState(false)
  const [orderSearch, setOrderSearch] = useState("")
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([])
  const [importingLines, setImportingLines] = useState(false)
  const [importedOrderIds, setImportedOrderIds] = useState<string[]>(() =>
    (sourceOrderIds || []),
  )

  // Calculate products with stock for the selected warehouse
  const productsWithStock = useMemo(() => {
    return products.map(p => ({
      ...p,
      stock: (p as any).warehouse_stocks?.find((ws: any) => ws.warehouse_id === warehouseId)?.qty || 0
    }))
  }, [products, warehouseId])

  const { lines, setLines, addLine, updateLine, selectProduct, removeLine, moveLine, totalAmount, totals, isValid, getSubmitData } = useLineItems({
    products: productsWithStock,
    priceField: "buy_price_ht",
    initialLines: (initialData?.items ?? prefill?.items)?.map((item: any) => {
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

  // --- Import from purchase orders -------------------------------------

  const importableOrders = useMemo(() => {
    const term = orderSearch.trim().toLowerCase()
    return (orders || []).filter((order) => {
      // With a supplier selected, only that supplier's orders can be linked
      // (the note itself is tied to one supplier).
      if (supplierId && order.supplier_id !== supplierId) return false
      if (!term) return true
      return (
        String(order.order_number ?? "").toLowerCase().includes(term) ||
        (order.order_id || "").toLowerCase().includes(term) ||
        (order.supplier_name || "").toLowerCase().includes(term)
      )
    })
  }, [orders, supplierId, orderSearch])

  const selectedOrders = useMemo(
    () => (orders || []).filter((order) => selectedOrderIds.includes(order.id)),
    [orders, selectedOrderIds],
  )
  const selectedSupplierCount = new Set(selectedOrders.map((order) => order.supplier_id)).size
  const canImportSelection = selectedOrders.length > 0 && selectedSupplierCount <= 1

  function openImportDialog() {
    setOrderSearch("")
    setSelectedOrderIds([])
    setImportOpen(true)
  }

  function toggleOrderSelection(orderId: string) {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId],
    )
  }

  function buildLineFromOrderItem(item: { product_id: string; qty: number; price: number }): LineItem | null {
    const product = products.find((p) => p.id === item.product_id)
    if (!product) return null

    const base = {
      id: Math.random(),
      product_id: item.product_id,
      product_name: product.name,
      qte: Number(item.qty) || 0,
      price: Number(item.price) || 0,
      tax_rate: product.tax_rate ?? 0,
    }
    return { ...base, ...computeLineTotals(base) }
  }

  async function handleImportFromOrders() {
    if (!canImportSelection || importingLines) return

    setImportingLines(true)
    const result = await getPurchaseOrderLines(selectedOrderIds)

    if (!result.success || !result.orders || !result.lines) {
      toast.error(result.error || "Ã‰chec du chargement des articles de la commande")
      setImportingLines(false)
      return
    }

    const imported: LineItem[] = []
    const unknownProductIds: string[] = []
    for (const item of result.lines) {
      const line = buildLineFromOrderItem(item)
      if (line) {
        imported.push(line)
      } else {
        unknownProductIds.push(item.product_id)
      }
    }

    if (imported.length === 0) {
      toast.error("Aucun article trouvÃ© dans les commandes sÃ©lectionnÃ©es")
      setImportingLines(false)
      return
    }

    // A note is tied to one supplier: adopt the order's supplier when the
    // form has none selected yet.
    if (!supplierId && result.orders[0]) {
      setSupplierId(result.orders[0].supplier_id)
    }

    setLines((prev) => [...prev, ...imported])
    setImportedOrderIds((prev) => Array.from(new Set([...prev, ...selectedOrderIds])))
    setImportOpen(false)
    setImportingLines(false)

    toast.success(`Articles importÃ©s (${imported.length} ligne${imported.length > 1 ? "s" : ""})`)
    if (unknownProductIds.length > 0) {
      toast.warning(`${unknownProductIds.length} article(s) introuvable(s) dans le catalogue ont Ã©tÃ© ignorÃ©s`)
    }
  }

  // ---------------------------------------------------------------------

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!supplierId) {
      toast.error("Veuillez sÃ©lectionner un fournisseur")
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
        delivery_note_id: deliveryNoteId,
        warehouse_id: warehouseId,
        lines: getSubmitData().map(line => ({ ...line, product_id: line.product_id })),
        source_order_ids: importedOrderIds,
      })
      : await createSupplierDeliveryNote({
        supplier_id: supplierId,
        delivery_note_id: deliveryNoteId,
        warehouse_id: warehouseId,
        lines: getSubmitData().map(line => ({ ...line, product_id: line.product_id })),
        source_order_ids: importedOrderIds,
      })

    if (result.success) {
      toast.success(initialData ? "Bon de livraison mis Ã  jour avec succÃ¨s" : "Bon de livraison crÃ©Ã© avec succÃ¨s")
      router.push("/dashboard/purchase/delivery-notes")
    } else {
      toast.error(result.error || "Ã‰chec de l'enregistrement du bon de livraison")
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{initialData ? "Modifier le Bon de RÃ©ception Fournisseur" : "DÃ©tails du Bon de RÃ©ception Fournisseur"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Fournisseur</Label>
              <EntitySearch
                entities={suppliers}
                value={supplierId}
                onSelect={setSupplierId}
                placeholder="SÃ©lectionner un fournisseur"
              />
            </div>
            <div className="space-y-2">
              <Label>NÂ° BL Fournisseur</Label>
              <Input
                placeholder="Ex: BL-2023-001"
                value={deliveryNoteId}
                onChange={(e) => setDeliveryNoteId(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Date de RÃ©ception</Label>
              <DatePicker
                date={date}
                setDate={setDate}
              />
            </div>
            <div className="space-y-2">
              <Label>EntrepÃ´t</Label>
              <Select value={warehouseId || undefined} onValueChange={(v) => setWarehouseId(v || "")} required>
                <SelectTrigger>
                  <SelectValue placeholder="SÃ©lectionner un entrepÃ´t" />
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
        emptyMessage="Aucun article ajoutÃ©"
        showTotalFooter={false}
        headerActions={
          orders && orders.length > 0 ? (
            <Button type="button" variant="outline" size="sm" onClick={openImportDialog}>
              <Import className="mr-2 h-4 w-4" />
              Importer depuis une commande
            </Button>
          ) : undefined
        }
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
          {loading ? (initialData ? "Mise Ã  jour..." : "CrÃ©ation...") : (initialData ? "Modifier le Bon de RÃ©ception" : "CrÃ©er le Bon de RÃ©ception")}
        </Button>
      </div>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Importer depuis une commande fournisseur</DialogTitle>
            <DialogDescription>
              SÃ©lectionnez une ou plusieurs commandes pour importer leurs articles. Les quantitÃ©s et les prix restent modifiables aprÃ¨s l&apos;import.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nÂ°, rÃ©fÃ©rence ou fournisseur..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="pl-8"
              />
            </div>

            <ScrollArea className="h-[300px] rounded-md border p-2">
              {importableOrders.length === 0 ? (
                <div className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
                  Aucune commande disponible
                </div>
              ) : (
                <div className="space-y-1">
                  {importableOrders.map((order) => {
                    const isImported = importedOrderIds.includes(order.id)
                    const isSelected = selectedOrderIds.includes(order.id)
                    return (
                      <div
                        key={order.id}
                        className={cn(
                          "flex items-center gap-3 rounded-md p-2 transition-colors",
                          isImported ? "cursor-default opacity-60" : "cursor-pointer hover:bg-muted",
                          isSelected && !isImported && "bg-muted",
                        )}
                        onClick={() => {
                          if (!isImported) toggleOrderSelection(order.id)
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          disabled={isImported}
                          onCheckedChange={() => {
                            if (!isImported) toggleOrderSelection(order.id)
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono text-sm font-medium">
                              BC-{order.order_number}
                            </span>
                            <span className="whitespace-nowrap text-sm font-semibold">
                              {formatCurrency(Number(order.total_ttc))}
                            </span>
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {order.supplier_name} â€¢ NÂ° {order.order_id || "â€”"} â€¢ {format(new Date(order.date), "dd/MM/yyyy")}
                          </div>
                        </div>
                        {isImported ? (
                          <StatusBadge tone="gray">ImportÃ©e</StatusBadge>
                        ) : (
                          <StatusBadge tone={statusToneOf(order.status)}>
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </StatusBadge>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>

            {selectedSupplierCount > 1 && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Les commandes sÃ©lectionnÃ©es doivent appartenir au mÃªme fournisseur.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleImportFromOrders} disabled={!canImportSelection || importingLines}>
              {importingLines
                ? "Import en cours..."
                : selectedOrderIds.length > 1
                  ? `Importer ${selectedOrderIds.length} commandes`
                  : "Importer la commande"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </form>
  )
}
