"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ArrowLeft, Download, Printer, MoreVertical } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { DocumentPrintTemplate } from "@/components/documents/document-print-template"
import { mergeDocumentItems } from "@/lib/document-utils"
import { useEffect } from "react"

export function InvoiceDetail({ invoice }: any) {
  const balance = invoice.total_ttc - invoice.amount_paid
  const isPaid = invoice.status === 'paid'

  const { mergedItems, conflicts } = mergeDocumentItems(invoice.items)

  useEffect(() => {
    if (conflicts.length > 0) {
      const conflictMsg = conflicts.map(c =>
        `- ${c.productName} est présent avec des prix différents (${c.price1} vs ${c.price2})`
      ).join('\n')
      alert(`Attention : Certains produits en doublon ont des prix différents et n'ont pas pu être fusionnés :\n\n${conflictMsg}`)
    }
  }, [conflicts])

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
            <p className="text-sm text-muted-foreground">{new Date(invoice.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button variant="outline" size="sm" className="hidden sm:flex">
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
              <span className="text-sm">{new Date(invoice.created_at).toLocaleDateString()}</span>
            </div>
            {invoice.due_date && (
              <div className="flex justify-between border-t pt-2">
                <span className="text-sm">Due Date</span>
                <span className="text-sm">{new Date(invoice.due_date).toLocaleDateString()}</span>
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

      {/* A4 Print Template */}
      <DocumentPrintTemplate
        type="INVOICE"
        number={invoice.invoice_number}
        date={invoice.created_at}
        dueDate={invoice.due_date}
        partnerName={invoice.customer_name}
        partnerAddress={invoice.customer_address}
        partnerPhone={invoice.customer_phone}
        partnerEmail={invoice.customer_email}
        items={mergedItems}
        totalHt={invoice.total_ht || (invoice.total_ttc / 1.2)} // Fallback if total_ht missing
        totalTtc={invoice.total_ttc}
        notes={invoice.notes}
        status={invoice.status}
      />
    </>
  )
}
