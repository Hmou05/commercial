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
import { createSupplierReturn, getPurchaseDeliveryNoteLines } from "../actions"
import { toast } from "sonner"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { formatCurrency, cn } from "@/lib/utils"

// Minimal delivery note row for the import dialog; the page selects exactly
// these columns.
export interface ImportableDeliveryNote {
  id: string
  delivery_note_number: number
  delivery_note_id: string
  entity_id: string
  entity_name: string
  date: string | Date
  total_ttc: number
  status: string
  warehouse_id?: string | null
}

const NOTE_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  received: "ReÃ§ue",
}

interface SupplierReturnFormProps {
  suppliers: { id: string; name: string }[]
  products: { id: string; name: string; price_ttc: number }[]
  notes?: ImportableDeliveryNote[]
}

interface ReturnItem {
  product_id: string
  quantity: number
  price: number
}

export default function SupplierReturnForm({ suppliers, products, notes }: SupplierReturnFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState<string | "">("")
  const [warehouseId, setWarehouseId] = useState<string | "">("")
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [reason, setReason] = useState("")
  const [items, setItems] = useState<ReturnItem[]>([{ product_id: "", quantity: 1, price: 0 }])

  // Import from delivery notes.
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
      // Stock must have been received for goods to be sent back.
      if (note.status !== "received") return false
      if (supplierId && note.entity_id !== supplierId) return false
      if (!term) return true
      return (
        String(note.delivery_note_number ?? "").toLowerCase().includes(term) ||
        (note.delivery_note_id || "").toLowerCase().includes(term) ||
        (note.entity_name || "").toLowerCase().includes(term)
      )
    })
  }, [notes, supplierId, noteSearch])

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
    const result = await getPurchaseDeliveryNoteLines(selectedNoteIds)

    if (!result.success || !result.notes || !result.lines) {
      toast.error(result.error || "Ã‰chec du chargement des articles du bon de rÃ©ception")
      setImportingLines(false)
      return
    }

    const imported: ReturnItem[] = result.lines.map((line) => ({
      product_id: String(line.product_id),
      quantity: Number(line.qty) || 1,
      price: Number(line.price) || 0,
    }))

    if (imported.length === 0) {
      toast.error("Aucun article trouvÃ© dans les bons de rÃ©ception sÃ©lectionnÃ©s")
      setImportingLines(false)
      return
    }

    // A return is tied to one supplier and one warehouse: adopt the first
    // source's when the form has none selected yet.
    if (!supplierId && result.notes[0]) {
      setSupplierId(result.notes[0].supplier_id)
    }
    if (!warehouseId && result.notes[0]?.warehouse_id) {
      setWarehouseId(result.notes[0].warehouse_id)
    }

    setItems((prev) => [...prev.filter((item) => item.product_id), ...imported])
    setImportedNoteIds((prev) => Array.from(new Set([...prev, ...selectedNoteIds])))
    setImportOpen(false)
    setImportingLines(false)

    toast.success(`Articles importÃ©s (${imported.length} ligne${imported.length > 1 ? "s" : ""})`)
  }

  // ---------------------------------------------------------------------

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!supplierId) {
      toast.error("Please select a supplier")
      return
    }

    if (items.length === 0 || items.some((item) => !item.product_id || item.quantity <= 0)) {
      toast.error("Please add at least one valid product")
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append("supplier_id", String(supplierId))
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

      const result = await createSupplierReturn(formData)

      if (result.success) {
        toast.success("Supplier return created successfully")
        router.push("/dashboard/purchase/returns")
        router.refresh()
      } else {
        toast.error(result.error || "Failed to create return")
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
              <Label htmlFor="supplier">Fournisseur *</Label>
              <EntitySearch
                entities={suppliers}
                value={supplierId}
                onSelect={setSupplierId}
                placeholder="SÃ©lectionner un fournisseur"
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
              placeholder="Enter reason for return"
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
                  Importer depuis un BR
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
          onClick={() => router.push("/dashboard/purchase/returns")}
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
            <DialogTitle>Importer depuis un bon de rÃ©ception</DialogTitle>
            <DialogDescription>
              SÃ©lectionnez un ou plusieurs bons de rÃ©ception reÃ§us pour importer leurs articles. Les quantitÃ©s et les prix restent modifiables aprÃ¨s l&apos;import.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nÂ°, rÃ©fÃ©rence ou fournisseur..."
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                className="pl-8"
              />
            </div>

            <ScrollArea className="h-[300px] rounded-md border p-2">
              {importableNotes.length === 0 ? (
                <div className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
                  Aucun bon de rÃ©ception reÃ§u disponible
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
                              BR-{note.delivery_note_number}
                            </span>
                            <span className="whitespace-nowrap text-sm font-semibold">
                              {formatCurrency(Number(note.total_ttc))}
                            </span>
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {note.entity_name} â€¢ NÂ° {note.delivery_note_id || "â€”"} â€¢ {format(new Date(note.date), "dd/MM/yyyy")}
                          </div>
                        </div>
                        {isImported ? (
                          <StatusBadge tone="gray">ImportÃ©</StatusBadge>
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
                Les bons de rÃ©ception sÃ©lectionnÃ©s doivent appartenir au mÃªme fournisseur.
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
                  ? `Importer ${selectedNoteIds.length} bons de rÃ©ception`
                  : "Importer le bon de rÃ©ception"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}
