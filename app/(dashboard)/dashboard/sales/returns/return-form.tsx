"use client"

import type React from "react"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StatusBadge, statusToneOf } from "@/components/ui/status-badge"
import { Import, Plus, Search, Trash2 } from "lucide-react"
import { createReturn, getSalesDeliveryNoteLines } from "./actions"
import { toast } from "sonner"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { formatCurrency, cn } from "@/lib/utils"

// Minimal delivery note row for the import dialog; the page selects exactly
// these columns.
export interface ImportableDeliveryNote {
  id: string
  delivery_note_number: number
  entity_id: string
  entity_name: string
  date: string | Date
  total_ttc: number
  status: string
  warehouse_id?: string | null
}

const NOTE_STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  validated: "Validée",
}

interface ReturnFormProps {
  customers: { id: string; name: string }[]
  products: { id: string; name: string; price_ttc: number }[]
  initialData?: any
  // Prefill for a return started from a source document (invoice detail
  // "Create Return" → ?invoice=) while the form still creates a new return.
  prefill?: { customer_id?: string; warehouse_id?: string | null; items?: { product_id: string; qty: number; price: number }[] }
  notes?: ImportableDeliveryNote[]
  sourceInvoiceIds?: string[]
}

interface ReturnItem {
  product_id: string
  quantity: number
  price: number
}

export default function ReturnForm({ customers, products, initialData, prefill, notes, sourceInvoiceIds }: ReturnFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState(initialData?.customer_id || prefill?.customer_id || "")
  const [warehouseId, setWarehouseId] = useState<string | "">(initialData?.warehouse_id || prefill?.warehouse_id || "")
  const [date, setDate] = useState<Date | undefined>(initialData?.return_date ? new Date(initialData.return_date) : new Date())
  const [reason, setReason] = useState(initialData?.reason || "")
  const [items, setItems] = useState<ReturnItem[]>(
    (initialData?.items || prefill?.items)?.map((item: any) => ({
      product_id: String(item.product_id),
      quantity: Number(item.qty) || 1,
      price: Number(item.price) || 0,
    })) || [{ product_id: "", quantity: 1, price: 0 }],
  )

  // Import from delivery notes: source ids start with the notes already
  // linked to this return (none here — the form always creates).
  const [importOpen, setImportOpen] = useState(false)
  const [noteSearch, setNoteSearch] = useState("")
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([])
  const [importingLines, setImportingLines] = useState(false)
  const [importedNoteIds, setImportedNoteIds] = useState<string[]>([])

  const addItem = () => {
    setItems([...items, { product_id: "", quantity: 1, price: 0 }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof ReturnItem, value: string | number) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }

    // Auto-populate price when product is selected
    if (field === "product_id") {
      const product = products.find((p) => p.id === value)
      if (product) {
        newItems[index].price = product.price_ttc
      }
    }

    setItems(newItems)
  }

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  }

  // --- Import from delivery notes -------------------------------------

  const importableNotes = useMemo(() => {
    const term = noteSearch.trim().toLowerCase()
    return (notes || []).filter((note) => {
      // Stock must still be with the customer for goods to come back.
      if (note.status !== "validated") return false
      if (customerId && note.entity_id !== customerId) return false
      if (!term) return true
      return (
        String(note.delivery_note_number ?? "").toLowerCase().includes(term) ||
        (note.entity_name || "").toLowerCase().includes(term)
      )
    })
  }, [notes, customerId, noteSearch])

  const selectedNotes = useMemo(
    () => (notes || []).filter((note) => selectedNoteIds.includes(note.id)),
    [notes, selectedNoteIds],
  )
  const selectedEntityCount = new Set(selectedNotes.map((note) => note.entity_id)).size
  const canImportSelection = selectedNotes.length > 0 && selectedEntityCount <= 1

  function openImportDialog() {
    setNoteSearch("")
    setSelectedNoteIds([])
    setImportOpen(true)
  }

  function toggleNoteSelection(noteId: string) {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId],
    )
  }

  async function handleImportFromNotes() {
    if (!canImportSelection || importingLines) return

    setImportingLines(true)
    const result = await getSalesDeliveryNoteLines(selectedNoteIds)

    if (!result.success || !result.notes || !result.lines) {
      toast.error(result.error || "Échec du chargement des articles du bon de livraison")
      setImportingLines(false)
      return
    }

    const imported: ReturnItem[] = result.lines.map((line) => ({
      product_id: String(line.product_id),
      quantity: Number(line.qty) || 1,
      price: Number(line.price) || 0,
    }))

    if (imported.length === 0) {
      toast.error("Aucun article trouvé dans les bons de livraison sélectionnés")
      setImportingLines(false)
      return
    }

    // A return is tied to one customer and one warehouse: adopt the first
    // source's when the form has none selected yet.
    if (!customerId && result.notes[0]) {
      setCustomerId(result.notes[0].customer_id)
    }
    if (!warehouseId && result.notes[0]?.warehouse_id) {
      setWarehouseId(result.notes[0].warehouse_id)
    }

    setItems((prev) => [...prev.filter((item) => item.product_id), ...imported])
    setImportedNoteIds((prev) => Array.from(new Set([...prev, ...selectedNoteIds])))
    setImportOpen(false)
    setImportingLines(false)

    toast.success(`Articles importés (${imported.length} ligne${imported.length > 1 ? "s" : ""})`)
  }

  // ---------------------------------------------------------------------

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!customerId) {
      toast.error("Please select a customer")
      return
    }

    if (items.length === 0 || items.some((item) => !item.product_id || item.quantity <= 0)) {
      toast.error("Please add at least one valid product")
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append("customer_id", customerId)
      formData.append("return_date", date?.toISOString() || new Date().toISOString())
      formData.append("reason", reason)
      formData.append("items", JSON.stringify(items))
      formData.append("total", calculateTotal().toString())
      if (warehouseId) {
        formData.append("warehouse_id", String(warehouseId))
      }
      if (importedNoteIds.length > 0) {
        formData.append("source_note_ids", JSON.stringify(importedNoteIds))
      }
      if (sourceInvoiceIds && sourceInvoiceIds.length > 0) {
        formData.append("source_invoice_ids", JSON.stringify(sourceInvoiceIds))
      }

      const result = await createReturn(formData)

      if (result && "success" in result && result.success) {
        toast.success("Return created successfully")
        router.push("/dashboard/sales/returns")
        router.refresh()
      } else {
        toast.error((result as any)?.error || "Failed to create return")
      }
    } catch (error) {
      toast.error("Failed to create return")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Return Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Client *</Label>
              <EntitySearch
                entities={customers}
                value={customerId}
                onSelect={setCustomerId}
                placeholder="Sélectionner un client"
              />
            </div>
            <div className="space-y-2">
              <Label>Date de Retour</Label>
              <DatePicker
                date={date}
                setDate={setDate}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="reason">Reason for Return</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for return (optional)"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Return Items</span>
            <div className="flex items-center gap-2">
              {notes && notes.length > 0 ? (
                <Button type="button" variant="outline" size="sm" onClick={openImportDialog}>
                  <Import className="mr-2 h-4 w-4" />
                  Importer depuis un BL
                </Button>
              ) : undefined}
              <Button type="button" onClick={addItem} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item, index) => (
            <div key={index} className="flex gap-4 items-end border-b pb-4">
              <div className="flex-1">
                <Label>Product</Label>
                <Select value={String(item.product_id)} onValueChange={(value) => updateItem(index, "product_id", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={String(product.id)}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-24">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", Number.parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="w-32">
                <Label>Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={item.price}
                  onChange={(e) => updateItem(index, "price", Number.parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="w-32">
                <Label>Total</Label>
                <Input type="text" value={(item.quantity * item.price).toFixed(2)} disabled className="bg-muted" />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          <div className="flex justify-end pt-4 border-t">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="text-2xl font-bold">{calculateTotal().toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/sales/returns")}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Return"}
        </Button>
      </div>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Importer depuis un bon de livraison</DialogTitle>
            <DialogDescription>
              Sélectionnez un ou plusieurs bons de livraison validés pour importer leurs articles. Les quantités et les prix restent modifiables après l&apos;import.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par n° ou client..."
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                className="pl-8"
              />
            </div>

            <ScrollArea className="h-[300px] rounded-md border p-2">
              {importableNotes.length === 0 ? (
                <div className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
                  Aucun bon de livraison validé disponible
                </div>
              ) : (
                <div className="space-y-1">
                  {importableNotes.map((note) => {
                    const isImported = importedNoteIds.includes(note.id)
                    const isSelected = selectedNoteIds.includes(note.id)
                    return (
                      <div
                        key={note.id}
                        className={cn(
                          "flex items-center gap-3 rounded-md p-2 transition-colors",
                          isImported ? "cursor-default opacity-60" : "cursor-pointer hover:bg-muted",
                          isSelected && !isImported && "bg-muted",
                        )}
                        onClick={() => {
                          if (!isImported) toggleNoteSelection(note.id)
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          disabled={isImported}
                          onCheckedChange={() => {
                            if (!isImported) toggleNoteSelection(note.id)
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono text-sm font-medium">
                              BL-{note.delivery_note_number}
                            </span>
                            <span className="whitespace-nowrap text-sm font-semibold">
                              {formatCurrency(Number(note.total_ttc))}
                            </span>
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {note.entity_name} • {format(new Date(note.date), "dd/MM/yyyy")}
                          </div>
                        </div>
                        {isImported ? (
                          <StatusBadge tone="gray">Importé</StatusBadge>
                        ) : (
                          <StatusBadge tone={statusToneOf(note.status)}>
                            {NOTE_STATUS_LABELS[note.status] || note.status}
                          </StatusBadge>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>

            {selectedEntityCount > 1 && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Les bons de livraison sélectionnés doivent appartenir au même client.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleImportFromNotes} disabled={!canImportSelection || importingLines}>
              {importingLines
                ? "Import en cours..."
                : selectedNoteIds.length > 1
                  ? `Importer ${selectedNoteIds.length} bons de livraison`
                  : "Importer le bon de livraison"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}
