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
import type { PurchaseInvoice, PaymentMethod } from "@/lib/types"
import { createSupplierPayment } from "./actions"

interface InvoiceOption extends PurchaseInvoice {
  supplier_name: string
}

interface SupplierPaymentFormProps {
  invoices: InvoiceOption[]
  paymentMethods: PaymentMethod[]
  preselectedInvoiceId?: string
}

export function SupplierPaymentForm({ invoices, paymentMethods, preselectedInvoiceId }: SupplierPaymentFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [invoiceId, setInvoiceId] = useState(preselectedInvoiceId || "")
  const [amount, setAmount] = useState("")
  const [paymentMethodId, setPaymentMethodId] = useState("")

  const selectedInvoice = invoices.find((i) => i.id === invoiceId)
  const balance = selectedInvoice ? selectedInvoice.total_ttc - selectedInvoice.amount_paid : 0

  useEffect(() => {
    if (selectedInvoice) {
      setAmount(balance.toFixed(2))
    }
  }, [invoiceId, balance, selectedInvoice])

  async function handleSubmit(formData: FormData) {
    if (!paymentMethodId) {
      toast.error("Please select a payment method")
      return
    }

    const amountValue = Number.parseFloat(amount)
    if (amountValue <= 0 || amountValue > balance) {
      toast.error("Invalid payment amount")
      return
    }

    setLoading(true)

    const result = await createSupplierPayment(formData)

    if (result.success) {
      toast.success("Payment recorded successfully")
      router.push("/dashboard/purchase/payments")
    } else {
      toast.error(result.error || "Failed to record payment")
    }

    setLoading(false)
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Payment Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Invoice</Label>
            <Select name="invoice_id" value={invoiceId} onValueChange={setInvoiceId} required>
              <SelectTrigger>
                <SelectValue placeholder="Select invoice" />
              </SelectTrigger>
              <SelectContent>
                {invoices.map((invoice) => (
                  <SelectItem key={invoice.id} value={invoice.id}>
                    SINV-{invoice.invoice_number} - {invoice.supplier_name} (
                    {(invoice.total_ttc - invoice.amount_paid).toLocaleString("en-US", {
                      style: "currency",
                      currency: "MAD",
                    })}{" "}
                    due)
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
                  {selectedInvoice.total_ttc.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Paid:</span>{" "}
                <span className="font-medium">
                  {selectedInvoice.amount_paid.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Balance:</span>{" "}
                <span className="font-medium text-orange-600">
                  {balance.toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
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
              <p className="text-sm text-destructive">Amount must be between 0.01 and {balance.toFixed(2)}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Payment Method</Label>
            <Select name="payment_method_id" value={paymentMethodId} onValueChange={setPaymentMethodId} required>
              <SelectTrigger>
                <SelectValue placeholder="Select method" />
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

          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea id="description" name="description" placeholder="Payment notes..." rows={3} />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !invoiceId || !paymentMethodId}>
              {loading ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
