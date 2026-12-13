"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { SalesInvoice, PaymentMethod } from "@/lib/types"
import { createPayment } from "./actions"

interface InvoiceOption extends SalesInvoice {
  customer_name: string
}

interface PaymentFormProps {
  invoices: InvoiceOption[]
  paymentMethods: PaymentMethod[]
  preselectedInvoiceId?: number
}

export function PaymentForm({ invoices, paymentMethods, preselectedInvoiceId }: PaymentFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customerId, setCustomerId] = useState<number | "">("")
  const [invoiceId, setInvoiceId] = useState<number | "">(preselectedInvoiceId ? Number(preselectedInvoiceId) : "")
  const [amount, setAmount] = useState("")
  const [paymentMethodId, setPaymentMethodId] = useState("")
  const [chequeDate, setChequeDate] = useState("")
  const [claimingDate, setClaimingDate] = useState("")
  const [chequeStatus, setChequeStatus] = useState("unclaimed")

  const showChequeFields = paymentMethodId === "cheque" || paymentMethodId === "LCN"

  // Get unique customers from invoices
  const uniqueCustomers = Array.from(
    new Map(invoices.map((i) => [i.customer_id, { id: i.customer_id, name: i.customer_name }])).values(),
  ).sort((a, b) => a.name.localeCompare(b.name))

  // Set initial customer if invoice is preselected
  useEffect(() => {
    if (preselectedInvoiceId) {
      const inv = invoices.find((i) => i.id === Number(preselectedInvoiceId))
      if (inv) {
        setCustomerId(inv.customer_id)
      }
    }
  }, [preselectedInvoiceId, invoices])

  const filteredInvoices = customerId ? invoices.filter((i) => i.customer_id === customerId) : []
  const selectedInvoice = invoices.find((i) => i.id === invoiceId)
  const balance = selectedInvoice ? selectedInvoice.total_ttc - selectedInvoice.amount_paid : 0

  useEffect(() => {
    if (selectedInvoice) {
      setAmount(balance.toFixed(2))
    }
  }, [invoiceId, balance, selectedInvoice])

  async function handleSubmit(formData: FormData) {
    if (!paymentMethodId) {
      toast.error("Veuillez sélectionner un mode de paiement")
      return
    }

    const amountValue = Number.parseFloat(amount)
    if (amountValue <= 0 || amountValue > balance) {
      toast.error("Montant du paiement invalide")
      return
    }

    setLoading(true)

    const result = await createPayment(formData)

    if (result.success) {
      toast.success("Paiement enregistré avec succès")
      router.push("/dashboard/sales/payments")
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
          <div className="space-y-2">
            <Label>Client</Label>
            <Select
              value={customerId?.toString()}
              onValueChange={(v) => {
                setCustomerId(v ? Number(v) : "")
                setInvoiceId("")
                setAmount("")
              }}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un client" />
              </SelectTrigger>
              <SelectContent>
                {uniqueCustomers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id.toString()}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Facture</Label>
            <input type="hidden" name="invoice_id" value={invoiceId?.toString()} />
            <Select
              value={invoiceId?.toString()}
              onValueChange={(v) => setInvoiceId(v ? Number(v) : "")}
              required
              disabled={!customerId}
            >
              <SelectTrigger>
                <SelectValue placeholder={customerId ? "Sélectionner une facture" : "Sélectionnez d'abord un client"} />
              </SelectTrigger>
              <SelectContent>
                {filteredInvoices.map((invoice) => (
                  <SelectItem key={invoice.id} value={invoice.id.toString()}>
                    FA-{invoice.invoice_number} (
                    {(invoice.total_ttc - invoice.amount_paid).toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "MAD",
                    })}{" "}
                    dû)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedInvoice && (
            <div className="rounded-md bg-muted p-4 space-y-1">
              <p className="text-sm">
                <span className="text-muted-foreground">Total:</span>{" "}
                <span className="font-medium">
                  {selectedInvoice.total_ttc.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Payé:</span>{" "}
                <span className="font-medium">
                  {selectedInvoice.amount_paid.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Solde:</span>{" "}
                <span className="font-medium text-destructive">
                  {balance.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
                </span>
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="amount">Montant</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              max={balance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            {amount && (Number.parseFloat(amount) > balance || Number.parseFloat(amount) <= 0) && (
              <p className="text-sm text-destructive">Le montant doit être compris entre 0,01 et {balance.toFixed(2)}</p>
            )}
          </div>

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

          {showChequeFields && (
            <>
              <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg bg-muted/30">
                <div className="space-y-2">
                  <Label>Date du {paymentMethodId === "LCN" ? "LCN" : "chèque"}</Label>
                  <Input type="date" name="cheque_date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Date d'encaissement</Label>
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

          <div className="space-y-2">
            <Label htmlFor="description">Description (optionnel)</Label>
            <Textarea id="description" name="description" placeholder="Notes de paiement..." rows={3} />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading || !invoiceId || !paymentMethodId}>
              {loading ? "Enregistrement..." : "Enregistrer le paiement"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
