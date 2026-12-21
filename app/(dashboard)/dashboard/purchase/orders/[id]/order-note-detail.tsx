"use client"

import { ArrowLeft, FileText, Truck, Printer } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime } from "@/lib/date-utils"
import { TemplateDocumentPrint } from "@/components/documents/template-document-print"
import { useDocumentPdf } from "@/hooks/use-document-pdf"
import { mergeDocumentItems } from "@/lib/document-utils"
import { DocumentLineItems } from "@/components/documents/document-line-items"
import { useEffect, useState, useMemo, useRef } from "react"
import { Download } from "lucide-react"
import { buildPrintData } from "@/lib/document-print-data"
import { defaultTemplateSpec, type DocType, type TemplateSpec } from "@/lib/document-templates"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"

const DOC_TYPE: DocType = "purchase_order"

interface OrderNoteDetailProps {
  orderNote: any
  templateSpec: TemplateSpec | null
  preparedBy: string | null
}

export function OrderNoteDetail({ orderNote, templateSpec, preparedBy }: OrderNoteDetailProps) {
  const [companyInfo, setCompanyInfo] = useState<any>(null)
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "draft":
        return "secondary"
      case "ordered":
        return "default"
      case "received":
        return "default"
      default:
        return "secondary"
    }
  }

  const initialItems = orderNote.items || orderNote.products || []
  const { mergedItems } = mergeDocumentItems(initialItems, { preventMerge: true })

  const data = useMemo(
    () => buildPrintData({ docType: DOC_TYPE, row: orderNote }, companyInfo, preparedBy),
    [orderNote, companyInfo, preparedBy],
  )
  const sheetRef = useRef<HTMLDivElement>(null)
  const { downloadPdf } = useDocumentPdf(sheetRef)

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
            onClick={() => downloadPdf(`BC_${data.number}.pdf`)}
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
              <span className="font-bold text-lg">{Number(orderNote.total_ttc || 0).toFixed(2)} DH</span>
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
          <CardTitle>Articles</CardTitle>
        </CardHeader>
        <CardContent>
          <DocumentLineItems items={mergedItems} />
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
                    {doc.type === "purchase_delivery_notes" ? (
                      <Truck className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-medium">
                        {/* child_document_type as type — see getOrderNote() */}
                        {doc.type === "purchase_delivery_notes" ? "Delivery Note" : "Invoice"} #{doc.number}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      href={
                        doc.type === "purchase_delivery_notes"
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
      <TemplateDocumentPrint
        spec={templateSpec ?? defaultTemplateSpec(DOC_TYPE)}
        data={data}
        sheetRef={sheetRef}
      />
    </div>
  )
}
