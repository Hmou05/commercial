"use client"

import { ArrowLeft, FileText, DollarSign, Truck, Printer } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime } from "@/lib/date-utils"
import { DocumentPrintTemplate } from "@/components/documents/document-print-template"
import { mergeDocumentItems } from "@/lib/document-utils"
import { useEffect, useState } from "react"
import { generateDocumentPDF } from "@/lib/pdf-utils"
import { Download } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"

interface InvoiceDetailProps {
  invoice: any
}

export function SupplierInvoiceDetail({ invoice }: InvoiceDetailProps) {
  const [companyInfo, setCompanyInfo] = useState<any>(null)
  const [showConflictDialog, setShowConflictDialog] = useState(false)
  const isPaid = invoice.status === "paid"
  const initialItems = invoice.items || invoice.products || []
  const { mergedItems, conflicts } = mergeDocumentItems(initialItems)
  const balance = invoice.total_ttc - invoice.amount_paid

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

  const conflictMsg = conflicts.map(c =>
    `- ${c.productName} (${c.price1} MAD vs ${c.price2} MAD)`
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 no-print">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/purchase/invoices">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{invoice.invoice_number}</h1>
            <Badge variant={isPaid ? "default" : "destructive"}>{invoice.status?.toUpperCase()}</Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Created {formatDateTime(invoice.created_at)}</p>
        </div>
        <div className="flex gap-2">
          {!isPaid && (
            <Button variant="default" size="sm" asChild>
              <Link href={`/dashboard/purchase/payments/new?invoice=${invoice.id}`}>
                <DollarSign className="h-4 w-4 mr-2" />
                Add Payment
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateDocumentPDF({
              type: "INVOICE",
              number: invoice.invoice_number,
              date: invoice.created_at,
              partnerName: invoice.supplier_name,
              partnerAddress: invoice.supplier_address,
              partnerPhone: invoice.supplier_phone,
              partnerEmail: invoice.supplier_email,
              items: mergedItems,
              totalHt: invoice.total_ht || (invoice.total_ttc / 1.2),
              totalTtc: invoice.total_ttc,
              notes: invoice.notes,
              company: companyInfo
            })}
          >
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 no-print">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Supplier Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Name:</span>
              <span className="ml-2 font-medium">{invoice.supplier_name}</span>
            </div>
            {invoice.supplier_email && (
              <div>
                <span className="text-muted-foreground">Email:</span>
                <span className="ml-2">{invoice.supplier_email}</span>
              </div>
            )}
            {invoice.supplier_phone && (
              <div>
                <span className="text-muted-foreground">Phone:</span>
                <span className="ml-2">{invoice.supplier_phone}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-bold">{Number(invoice.total_ttc || 0).toFixed(2)} MAD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount Paid:</span>
              <span className="text-green-600">{Number(invoice.amount_paid || 0).toFixed(2)} MAD</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="text-muted-foreground font-medium">Balance:</span>
              <span className={`font-bold text-lg ${balance > 0 ? "text-red-600" : "text-green-600"}`}>
                {Number(balance || 0).toFixed(2)} MAD
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="no-print">
        <CardHeader>
          <CardTitle>Products</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mergedItems.map((item: any, index: number) => (
                <TableRow key={item.id || index}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell className="font-medium">{item.product_name}</TableCell>
                  <TableCell className="text-right">{item.qty}</TableCell>
                  <TableCell className="text-right">{Number(item.price || 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right font-medium">
                    {Number(item.total || 0).toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {invoice.payments && invoice.payments.length > 0 && (
        <Card className="no-print">
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {invoice.payments.map((payment: any) => (
                <div key={payment.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="text-sm font-medium">{Number(payment.amount || 0).toFixed(2)} MAD</p>
                    <p className="text-xs text-muted-foreground">{payment.payment_method_name}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDateTime(payment.created_at)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* A4 Print Template */}
      <DocumentPrintTemplate
        type="INVOICE"
        number={invoice.invoice_number}
        date={invoice.created_at}
        partnerName={invoice.supplier_name}
        partnerAddress={invoice.supplier_address}
        partnerPhone={invoice.supplier_phone}
        partnerEmail={invoice.supplier_email}
        items={mergedItems}
        totalHt={invoice.total_ht || (invoice.total_ttc / 1.2)}
        totalTtc={invoice.total_ttc}
        notes={invoice.notes}
        status={invoice.status}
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
    </div>
  )
}
