"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Customer, Product } from "@/lib/types"
import { createQuote } from "./actions"
import { getCustomerProductPrices } from "../invoices/actions"
import { useLineItems } from "@/hooks/use-line-items"
import { LineItemsTable } from "@/components/documents/line-items-table"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus } from "lucide-react"

interface QuoteFormProps {
  customers: Customer[]
  products: (Product & { tax_rate?: number })[]
  // Focus mode / project context: the party and project already chosen
  // before the form opens. The party stays changeable; the project is fixed.
  defaultCustomerId?: string | null
  project?: { id: string; title: string; customer_id: string } | null
}

export function QuoteForm({ customers, products, defaultCustomerId, project }: QuoteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  // Form State
  const [quoteTitle, setQuoteTitle] = useState<string>("")
  const [customerId, setCustomerId] = useState<string | "">(project?.customer_id || defaultCustomerId || "")
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [customerPrices, setCustomerPrices] = useState<Record<string, number>>({})

  // Fetch customer product prices when customer changes
  useEffect(() => {
    if (customerId) {
      getCustomerProductPrices(customerId).then(setCustomerPrices)
    } else {
      setCustomerPrices({})
    }
  }, [customerId])

  const {
    lines,
    addLine,
    updateLine,
    selectProduct,
    removeLine,
    moveLine,
    totals
  } = useLineItems({
    products,
    initialLines: [{
      id: Math.random(),
      product_id: "" as any,
      product_name: "",
      qte: 1,
      price: 0,
      tax_rate: 0,
      net_amount: 0,
      tax_amount: 0,
      total_amount: 0,
    }]
  })

  function handleAddLine() {
    if (!customerId) {
      toast.error("Please select a customer first")
      return
    }
    addLine()
  }

  // Use totals from hook
  const totalHt = totals.totalHt
  const totalTva = totals.totalTax
  const totalTtc = totals.totalTtc

  function getSubmitData() {
    return lines.map((l, index) => ({
      order_no: index + 1,
      product_id: l.product_id,
      qte: l.qte,
      price: l.price,
      net_amount: l.net_amount,
      tax_amount: l.tax_amount,
      total_amount: l.total_amount
    }))
  }

  async function handleSubmit() {
    if (!quoteTitle.trim() && project) {
      toast.error("Un devis de projet doit porter un titre (le budget du projet)")
      return
    }
    if (!customerId) {
      toast.error("Please select a customer")
      return
    }

    if (lines.length === 0) {
      toast.error("Please add at least one line item")
      return
    }

    setLoading(true)

    const result = await createQuote({
      customer_id: project?.customer_id || customerId,
      project_id: project?.id ?? null,
      title: quoteTitle.trim() || null,
      date: date?.toISOString(),
      lines: getSubmitData(),
    })

    if (result.success) {
      toast.success("Quote created successfully")
      router.push("/dashboard/sales/quotes")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to create quote")
    }

    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Détails du Devis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={project ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "grid grid-cols-1 gap-4"}>
              <div className="space-y-2">
                <Label>Titre du devis{project ? "" : " (optionnel)"}</Label>
                <Input
                  value={quoteTitle}
                  onChange={(e) => setQuoteTitle(e.target.value)}
                  placeholder={project ? "Ex : Réseau d'irrigation — phase 1" : "Ex : Installation pompe"}
                  required={!!project}
                />
              </div>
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
              <div className="space-y-2">
                <Label>Date du Devis</Label>
                <DatePicker
                  date={date}
                  setDate={setDate}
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
            </div>
          </CardContent>
        </Card>

        <LineItemsTable
          lines={lines}
          products={products}
          totalAmount={totalHt}
          onAddLine={handleAddLine}
          onUpdateLine={updateLine}
          onSelectProduct={selectProduct}
          onRemoveLine={removeLine}
          onMoveLine={moveLine}
          isSales={false}
          emptyMessage="Aucun article ajouté"
          customerPrices={customerPrices}
          showTotalFooter={false}
        />

        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-end">
              <div className="w-1/3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total HT:</span>
                  <span className="font-medium">{totalHt.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">TVA:</span>
                  <span className="font-medium">{totalTva.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalTtc.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Création..." : "Créer le Devis"}
          </Button>
        </div>
      </form>
    </div>
  )
}
