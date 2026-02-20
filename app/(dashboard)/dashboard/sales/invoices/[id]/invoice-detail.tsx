"use client"
import { format } from "date-fns"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ArrowLeft, Download, Printer, MoreVertical } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { DocumentPrintTemplate } from "@/components/documents/document-print-template"
import { mergeDocumentItems } from "@/lib/document-utils"
import { useEffect, useState, useMemo } from "react"
import { generateDocumentPDF } from "@/lib/pdf-utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"

export function InvoiceDetail({ invoice }: any) {
  const [companyInfo, setCompanyInfo] = useState<any>(null)
  const [showConflictDialog, setShowConflictDialog] = useState(false)
  const balance = invoice.total_ttc - invoice.amount_paid
  const isPaid = invoice.status === 'paid'

  const { mergedItems, conflicts } = useMemo(() => mergeDocumentItems(invoice.items), [invoice.items])

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch("/api/settings?category=company")
        if (response.ok) {
          const data = await response.json()
          if (data.data) {
            setCompanyInfo({
              name: data.data.companyName,
              sub_title: data.data.sub_title,
              address: data.data.address,
              phone: data.data.phone,
              ice: data.data.taxId,
              rc: data.data.rc,
              patente: data.data.patente,
              tax_id: data.data.taxId,
              rib: data.data.rib,
              bank: data.data.bank,
              logo_url: data.data.logo_url,
            })
          }
        }
      } catch (error) {
        console.error("Error loading company settings:", error)
      }
    }
    loadSettings()
  }, [])

  useEffect(() => {
    if (conflicts.length > 0) {
      setShowConflictDialog(true)
    }
  }, [conflicts])

  const conflictMsg = conflicts.map((c: any) =>
    `- ${c.productName} (${c.price1} MAD vs ${c.price2} MAD)`
  )

  return (
    <>
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/sales/invoices">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{invoice.invoice_number}</h1>
            <p className="text-sm text-muted-foreground">{format(new Date(invoice.created_at), "dd/MM/yyyy")}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="hidden sm:flex"
            onClick={() => generateDocumentPDF({
              type: "INVOICE",
              number: invoice.invoice_number.toString().padStart(5, '0') + '/2025',
              date: invoice.date || invoice.created_at,
              partnerName: invoice.customer_name,
              partnerAddress: invoice.customer_address,
              partnerPhone: invoice.customer_phone,
              partnerIce: invoice.customer_ice,
              items: mergedItems,
              totalHt: invoice.total_ht,
              totalTtc: invoice.total_ttc,
              notes: invoice.notes,
              company: companyInfo
            })}
          >
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/sales/invoices/${invoice.id}/edit`}>Edit Invoice</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/sales/returns/new?invoice=${invoice.id}`}>Create Return</Link>
              </DropdownMenuItem>
              {!isPaid && (
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/sales/payments/new?invoice=${invoice.id}`}>Add Payment</Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 no-print">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(invoice.total_ttc)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Amount Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(invoice.amount_paid)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${balance > 0 ? "text-destructive" : "text-green-600"}`}>
              {formatCurrency(balance)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 no-print">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="font-semibold">{invoice.customer_name}</p>
              <p className="text-sm text-muted-foreground">{invoice.customer_email}</p>
              <p className="text-sm text-muted-foreground">{invoice.customer_phone}</p>
              <p className="text-sm text-muted-foreground">{invoice.customer_address}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invoice Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm">Status</span>
              <Badge variant={isPaid ? "default" : "secondary"}>{invoice.status.toUpperCase()}</Badge>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="text-sm">Created</span>
              <span className="text-sm">{format(new Date(invoice.created_at), "dd/MM/yyyy")}</span>
            </div>
            {invoice.due_date && (
              <div className="flex justify-between border-t pt-2">
                <span className="text-sm">Due Date</span>
                <span className="text-sm">{format(new Date(invoice.due_date), "dd/MM/yyyy")}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="no-print">
        <CardHeader>
          <CardTitle>Line Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-medium">Product</th>
                  <th className="text-right py-2 font-medium">Qty</th>
                  <th className="text-right py-2 font-medium">Unit Price</th>
                  <th className="text-right py-2 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {mergedItems.map((item: any, index: number) => (
                  <tr key={item.id || index} className="border-b">
                    <td className="py-3">{item.product_name}</td>
                    <td className="text-right py-3">{item.qty}</td>
                    <td className="text-right py-3">{formatCurrency(item.price)}</td>
                    <td className="text-right py-3 font-medium">{formatCurrency(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {invoice.paid && (
        <Card className="no-print">
          <CardHeader>
            <CardTitle>Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Payment history would be displayed here</p>
          </CardContent>
        </Card>
      )}

      <DocumentPrintTemplate
        type="INVOICE"
        number={invoice.invoice_number.toString().padStart(5, '0') + '/2025'}
        date={invoice.date || invoice.created_at}
        partnerName={invoice.customer_name}
        partnerAddress={invoice.customer_address}
        partnerPhone={invoice.customer_phone}
        partnerIce={invoice.customer_ice}
        items={mergedItems}
        totalHt={invoice.total_ht}
        totalTtc={invoice.total_ttc}
        notes={invoice.notes}
        company={companyInfo}
      />

      <AlertDialog open={showConflictDialog} onOpenChange={setShowConflictDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Product Conflicts Detected</AlertDialogTitle>
            <AlertDialogDescription>
              Some duplicate products have different prices and could not be merged automatically:
              <ul className="mt-4 space-y-2 list-disc pl-4 text-destructive font-medium">
                {conflictMsg.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowConflictDialog(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
