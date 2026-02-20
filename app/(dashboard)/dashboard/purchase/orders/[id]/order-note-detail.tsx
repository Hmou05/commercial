"use client"

import { ArrowLeft, FileText, Truck, Printer } from "lucide-react"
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

interface OrderNoteDetailProps {
  orderNote: any
}

export function OrderNoteDetail({ orderNote }: OrderNoteDetailProps) {
  const [companyInfo, setCompanyInfo] = useState<any>(null)
  const [showConflictDialog, setShowConflictDialog] = useState(false)
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "draft":
        return "secondary"
      case "sent":
        return "default"
      case "confirmed":
        return "default"
      case "received":
        return "default"
      case "cancelled":
        return "destructive"
      default:
        return "secondary"
    }
  }

  const initialItems = orderNote.items || orderNote.products || []
  const { mergedItems, conflicts } = mergeDocumentItems(initialItems)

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
          <Link href="/dashboard/purchase/orders">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{orderNote.order_number}</h1>
            <Badge variant={getStatusColor(orderNote.status)}>{orderNote.status?.toUpperCase()}</Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Created {formatDateTime(orderNote.created_at)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/purchase/orders/${orderNote.id}/edit`}>
              <FileText className="h-4 w-4 mr-2" />
              Edit Order
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/purchase/delivery-notes/new?from_order=${orderNote.id}`}>
              <Truck className="h-4 w-4 mr-2" />
              Create Delivery Note
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateDocumentPDF({
              type: "PURCHASE ORDER",
              number: orderNote.order_number,
              date: orderNote.created_at,
              partnerName: orderNote.supplier_name,
              partnerAddress: orderNote.supplier_address,
              partnerPhone: orderNote.supplier_phone,
              partnerEmail: orderNote.supplier_email,
              items: mergedItems,
              totalHt: orderNote.total_ht || (orderNote.total_ttc / 1.2),
              totalTtc: orderNote.total_ttc,
              notes: orderNote.notes,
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
              <span className="ml-2 font-medium">{orderNote.supplier_name}</span>
            </div>
            {orderNote.supplier_email && (
              <div>
                <span className="text-muted-foreground">Email:</span>
                <span className="ml-2">{orderNote.supplier_email}</span>
              </div>
            )}
            {orderNote.supplier_phone && (
              <div>
                <span className="text-muted-foreground">Phone:</span>
                <span className="ml-2">{orderNote.supplier_phone}</span>
              </div>
            )}
            {orderNote.supplier_address && (
              <div>
                <span className="text-muted-foreground">Address:</span>
                <span className="ml-2">{orderNote.supplier_address}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-bold text-lg">{Number(orderNote.total_ttc || 0).toFixed(2)} MAD</span>
            </div>
            <div className="flex justify-between border-t pt-2 mt-2">
              <span className="text-muted-foreground">Validity:</span>
              <span>{orderNote.validity_days || 30} days</span>
            </div>
            {orderNote.notes && (
              <div className="flex flex-col gap-1 pt-2">
                <span className="text-muted-foreground">Notes:</span>
                <p className="bg-muted p-2 rounded text-xs">{orderNote.notes}</p>
              </div>
            )}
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

      {orderNote.child_documents && orderNote.child_documents.length > 0 && (
        <Card className="no-print">
          <CardHeader>
            <CardTitle>Related Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {orderNote.child_documents.map((doc: any) => (
                <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {doc.type === "SupplierDeliveryNote" ? (
                      <Truck className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-medium">
                        {doc.type === "SupplierDeliveryNote" ? "Delivery Note" : "Invoice"} #{doc.number}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      href={
                        doc.type === "SupplierDeliveryNote"
                          ? `/dashboard/purchase/delivery-notes/${doc.id}`
                          : `/dashboard/purchase/invoices/${doc.id}`
                      }
                    >
                      View
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* A4 Print Template */}
      {/* A4 Print Template is disabled for Purchase Orders */}
      <DocumentPrintTemplate
        type="PURCHASE ORDER"
        number={orderNote.order_number}
        date={orderNote.created_at}
        partnerName={orderNote.supplier_name}
        partnerAddress={orderNote.supplier_address}
        partnerPhone={orderNote.supplier_phone}
        partnerEmail={orderNote.supplier_email}
        items={mergedItems}
        totalHt={orderNote.total_ht || (orderNote.total_ttc / 1.2)}
        totalTtc={orderNote.total_ttc}
        notes={orderNote.notes}
        status={orderNote.status}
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
