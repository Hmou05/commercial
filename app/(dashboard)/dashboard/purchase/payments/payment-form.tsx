"use client"

import { formatCurrency } from "@/lib/utils"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { PurchaseInvoice, PaymentMethod } from "@/lib/types"
import { createSupplierPayment } from "./actions"

interface InvoiceOption extends PurchaseInvoice {
  supplier_name: string
}

interface SupplierPaymentFormProps {
  invoices: InvoiceOption[]
  paymentMethods: PaymentMethod[]
  preselectedInvoiceId?: string
  // Focus mode: preselected supplier (may have no open invoices yet, so the
  // name is carried too to keep the Select displayable).
  defaultSupplierId?: string | null
  defaultSupplierName?: string | null
}

// Spreads an amount FIFO (oldest invoice first) over the selected invoices
// — the same rule the server applies when the payment is recorded.
function allocateFifo(
  invoices: InvoiceOption[],
  selectedIds: string[],
  amount: number,
): Array<{ id: string; label: string; share: number }> {
  let remaining = amount
  const out: Array<{ id: string; label: string; share: number }> = []
  for (const inv of invoices) {
    if (remaining <= 0) break
    if (!selectedIds.includes(inv.id)) continue
    const balance = Math.max(0, Number(inv.total_ttc) - Number(inv.amount_paid))
    const share = Math.min(balance, remaining)
    if (share <= 0) continue
    out.push({ id: inv.id, label: `FAP-${inv.invoice_number}`, share: Number(share.toFixed(2)) })
    remaining = Number((remaining - share).toFixed(2))
  }
  return out
}

export function SupplierPaymentForm({ invoices, paymentMethods, preselectedInvoiceId, defaultSupplierId, defaultSupplierName }: SupplierPaymentFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [supplierId, setSupplierId] = useState<string | "">(defaultSupplierId || "")
  const [selectedIds, setSelectedIds] = useState<string[]>(
    preselectedInvoiceId ? [preselectedInvoiceId] : [],
  )
  const [amount, setAmount] = useState("")
  const [paymentMethodId, setPaymentMethodId] = useState("")
  const [chequeDate, setChequeDate] = useState("")
  const [claimingDate, setClaimingDate] = useState("")
  const [chequeStatus, setChequeStatus] = useState("unclaimed")

  const showChequeFields = paymentMethodId === "cheque" || paymentMethodId === "LCN"

  // Get unique suppliers from invoices; keep a focused supplier without any
  // open invoice visible in the Select (its list will just be empty).
  const uniqueSuppliers = Array.from(
    new Map(invoices.map((i) => [i.supplier_id, { id: i.supplier_id, name: i.supplier_name }])).values(),
  )
  if (defaultSupplierId && defaultSupplierName && !uniqueSuppliers.some((s) => s.id === defaultSupplierId)) {
    uniqueSuppliers.push({ id: defaultSupplierId, name: defaultSupplierName })
  }
  uniqueSuppliers.sort((a, b) => a.name.localeCompare(b.name))

  // Set initial supplier if an invoice is preselected
  useEffect(() => {
    if (preselectedInvoiceId) {
      const inv = invoices.find((i) => i.id === preselectedInvoiceId)
      if (inv) {
        setSupplierId(inv.supplier_id)
      }
    }
  }, [preselectedInvoiceId, invoices])

  // Open invoices of the selected supplier, FIFO order (oldest first —
  // also the order the payment amount is allocated in)
  const openInvoices = (supplierId ? invoices.filter((i) => i.supplier_id === supplierId) : [])
    .filter((i) => Number(i.total_ttc) - Number(i.amount_paid) > 0)
    .sort((a, b) => (new Date(a.date || "").getTime() || 0) - (new Date(b.date || "").getTime() || 0) || a.id.localeCompare(b.id))

  const selectedInvoices = openInvoices.filter((i) => selectedIds.includes(i.id))
  const totalBalance = selectedInvoices.reduce(
    (sum, i) => sum + Math.max(0, Number(i.total_ttc) - Number(i.amount_paid)),
    0,
  )
  const selectionKey = selectedIds.join(",")

  // Keep the amount prefilled with the full selected balance (editable below)
  useEffect(() => {
    setAmount(totalBalance > 0 ? totalBalance.toFixed(2) : "")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey, supplierId])

  const preview = amount
    ? allocateFifo(openInvoices, selectedIds, Number(Number.parseFloat(amount).toFixed(2)))
    : []

  function toggleInvoice(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function handleSubmit(formData: FormData) {
    if (selectedIds.length === 0) {
      toast.error("Veuillez sélectionner au moins une facture")
      return
    }
    if (!paymentMethodId) {
      toast.error("Veuillez sélectionner un mode de paiement")
      return
    }

    // Accept more than 2 decimals as the rounded toFixed(2) value
    const amountValue = Number(Number.parseFloat(amount).toFixed(2))
    if (isNaN(amountValue) || amountValue <= 0 || amountValue > totalBalance) {
      toast.error("Montant du paiement invalide")
      return
    }

    // Record and show the rounded value, not the raw input
    const rounded = amountValue.toFixed(2)
    formData.set("amount", rounded)
    setAmount(rounded)
    for (const id of selectedIds) {
      formData.append("invoice_ids", id.toString())
    }

    setLoading(true)

    const result = await createSupplierPayment(formData)

    if (result.success) {
      toast.success("Paiement enregistré avec succès")
      router.push("/dashboard/purchase/payments")
    } else {
      toast.error(result.error || "Échec de l'enregistrement du paiement")
    }

    setLoading(false)
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Détails du paiement</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-4">
          {/* 1. Fournisseur */}
          <div className="space-y-2">
            <Label>Fournisseur</Label>
            <Select
              value={supplierId || undefined}
              onValueChange={(v) => {
                setSupplierId(v || "")
                setSelectedIds([])
                setAmount("")
              }}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un fournisseur" />
              </SelectTrigger>
              <SelectContent>
                {uniqueSuppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 2. Facture(s) — several can share one payment */}
          <div className="space-y-2">
            <Label>Facture(s)</Label>
            {!supplierId ? (
              <p className="text-sm text-muted-foreground">Sélectionnez d&apos;abord un fournisseur</p>
            ) : openInvoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune facture en attente de paiement</p>
            ) : (
              <div className="rounded-md border p-2 max-h-64 overflow-y-auto space-y-1">
                {openInvoices.map((invoice) => {
                  const outstanding = Math.max(0, Number(invoice.total_ttc) - Number(invoice.amount_paid))
                  const checked = selectedIds.includes(invoice.id)
                  return (
                    <label
                      key={invoice.id}
                      className="flex items-center gap-3 rounded px-2 py-1.5 hover:bg-muted cursor-pointer"
                    >
                      <Checkbox checked={checked} onCheckedChange={() => toggleInvoice(invoice.id)} />
                      <span className="font-medium">
                        FAP-{invoice.invoice_number}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {invoice.date ? new Date(invoice.date).toLocaleDateString("fr-FR") : "—"}
                      </span>
                      <span className="ml-auto font-mono text-sm">{formatCurrency(outstanding)} dû</span>
                    </label>
                  )
                })}
              </div>
            )}
            {selectedInvoices.length > 0 && (
              <p className="text-sm">
                <span className="text-muted-foreground">Solde sélectionné :</span>{" "}
                <span className="font-medium text-orange-600">{formatCurrency(totalBalance)}</span>
              </p>
            )}
          </div>

          {/* 3. Montant */}
          <div className="space-y-2">
            <Label htmlFor="amount">Montant</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="any"
              min="0.01"
              max={totalBalance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              disabled={selectedInvoices.length === 0}
            />
            {amount && (Number.parseFloat(amount) > totalBalance || Number.parseFloat(amount) <= 0) && (
              <p className="text-sm text-destructive">Le montant doit être compris entre 0,01 et {totalBalance.toFixed(2)}</p>
            )}
            {preview.length > 0 && Number.parseFloat(amount) <= totalBalance && (
              <div className="rounded-md bg-muted/50 px-3 py-2 text-sm space-y-1">
                <p className="text-xs font-medium uppercase text-muted-foreground">Répartition</p>
                {preview.map((p) => (
                  <p key={p.id} className="flex justify-between">
                    <span className="font-medium">{p.label}</span>
                    <span className="font-mono">{formatCurrency(p.share)}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* 4. Mode de paiement */}
          <div className="space-y-2">
            <Label>Mode de paiement</Label>
            <input type="hidden" name="payment_method_id" value={paymentMethodId} />
            <Select value={paymentMethodId} onValueChange={setPaymentMethodId} required>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un mode" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method} value={method}>
                    {method.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 5. Détails du chèque / LCN */}
          {showChequeFields && (
            <>
              <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg bg-muted/30">
                <div className="space-y-2">
                  <Label>Date du {paymentMethodId === "LCN" ? "LCN" : "chèque"}</Label>
                  <Input type="date" name="cheque_date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Date d&apos;encaissement</Label>
                  <Input type="date" name="claiming_date" value={claimingDate} onChange={(e) => setClaimingDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Statut</Label>
                  <input type="hidden" name="cheque_status" value={chequeStatus} />
                  <Select value={chequeStatus} onValueChange={setChequeStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unclaimed">Non encaissé</SelectItem>
                      <SelectItem value="claimed">Encaissé</SelectItem>
                      <SelectItem value="cancelled">Annulé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}

          {/* 6. Note */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optionnel)</Label>
            <Textarea id="description" name="description" placeholder="Notes de paiement..." rows={3} />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading || selectedIds.length === 0 || !paymentMethodId}>
              {loading ? "Enregistrement..." : "Enregistrer le paiement"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
