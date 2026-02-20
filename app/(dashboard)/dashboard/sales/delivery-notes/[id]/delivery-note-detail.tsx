"use client"

import { ArrowLeft, FileText, Package, Pencil, Trash2, Receipt, CheckCircle, Clock, Printer } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DocumentPrintTemplate } from "@/components/documents/document-print-template"
import { mergeDocumentItems } from "@/lib/document-utils"
import { useEffect, useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { generateDocumentPDF } from "@/lib/pdf-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"
import { formatDateTime } from "@/lib/date-utils"
import { deleteDeliveryNote, updateDeliveryNoteStatus } from "../actions"
import { toast } from "sonner"

interface DeliveryNoteDetailProps {
  deliveryNote: any
}

export function CustomerDeliveryNoteDetail({ deliveryNote }: DeliveryNoteDetailProps) {
  const router = useRouter()
  const [companyInfo, setCompanyInfo] = useState<any>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [showConflictDialog, setShowConflictDialog] = useState(false)

  const initialItems = deliveryNote.items || deliveryNote.products || []
  const { mergedItems, conflicts } = useMemo(() => mergeDocumentItems(initialItems), [initialItems])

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

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this delivery note?")) return

    const result = await deleteDeliveryNote(deliveryNote.id)
    if (result.success) {
      toast.success("Delivery note deleted")
      router.push("/dashboard/sales/delivery-notes")
    } else {
      toast.error(result.error || "Failed to delete delivery note")
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    setStatusLoading(true)
    const result = await updateDeliveryNoteStatus(deliveryNote.id, newStatus as 'draft' | 'validated')
    if (result.success) {
      toast.success(`Status updated to ${newStatus}`)
      router.refresh()
    } else {
      toast.error(result.error || "Failed to update status")
    }
    setStatusLoading(false)
  }

  const getStatusColor = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "draft":
        return "secondary"
      case "validated":
        return "default"
      case "cancelled":
        return "destructive"
      default:
        return "secondary"
    }
  }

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
          <Link href="/dashboard/sales/delivery-notes">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{deliveryNote.delivery_note_number}</h1>
            {deliveryNote.status && (
              <Badge variant={getStatusColor(deliveryNote.status)}>{deliveryNote.status.toUpperCase()}</Badge>
            )}
          </div>
          <p className="text-muted-foreground text-sm mt-1">Created {formatDateTime(deliveryNote.created_at)}</p>
        </div>
        <div className="flex gap-2 items-center">
          <Select
            value={deliveryNote.status || 'draft'}
            onValueChange={handleStatusChange}
            disabled={statusLoading}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Draft
                </div>
              </SelectItem>
              <SelectItem value="validated">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Validated
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          {deliveryNote.status === 'validated' && (
            <Button variant="default" size="sm" asChild>
              <Link href={`/dashboard/sales/invoices/new?from_delivery=${deliveryNote.id}`}>
                <Receipt className="h-4 w-4 mr-2" />
                Create Invoice
              </Link>
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/sales/delivery-notes/${deliveryNote.id}/edit`}>
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={handleDelete} className="text-destructive">
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateDocumentPDF({
              type: "DELIVERY NOTE",
              number: deliveryNote.delivery_note_number,
              date: deliveryNote.created_at,
              partnerName: deliveryNote.customer_name,
              partnerAddress: deliveryNote.customer_address,
              partnerPhone: deliveryNote.customer_phone,
              partnerEmail: deliveryNote.customer_email,
              partnerIce: deliveryNote.customer_ice,
              items: mergedItems,
              totalHt: deliveryNote.total_ht || (deliveryNote.total_ttc / 1.2),
              totalTtc: deliveryNote.total_ttc,
              notes: deliveryNote.notes,
              company: companyInfo
            })}
          >
            <FileText className="h-4 w-4 mr-2" />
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
            <CardTitle className="text-base">Customer Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Name:</span>
              <span className="ml-2 font-medium">{deliveryNote.customer_name}</span>
            </div>
            {deliveryNote.customer_email && (
              <div>
                <span className="text-muted-foreground">Email:</span>
                <span className="ml-2">{deliveryNote.customer_email}</span>
              </div>
            )}
            {deliveryNote.customer_phone && (
              <div>
                <span className="text-muted-foreground">Phone:</span>
                <span className="ml-2">{deliveryNote.customer_phone}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Delivery Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-bold text-lg">{(deliveryNote.total_ttc || 0).toLocaleString("en-US", { style: "currency", currency: "MAD" })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Items:</span>
              <span>{mergedItems.length || 0}</span>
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

      {deliveryNote.child_documents && deliveryNote.child_documents.length > 0 && (
        <Card className="no-print">
          <CardHeader>
            <CardTitle>Related Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {deliveryNote.child_documents.map((doc: any) => (
                <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-medium">Invoice #{doc.number}</p>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/dashboard/sales/invoices/${doc.id}`}>View</Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <DocumentPrintTemplate
        type="DELIVERY NOTE"
        number={deliveryNote.delivery_note_number}
        date={deliveryNote.created_at}
        partnerName={deliveryNote.customer_name}
        partnerAddress={deliveryNote.customer_address}
        partnerPhone={deliveryNote.customer_phone}
        partnerEmail={deliveryNote.customer_email}
        partnerIce={deliveryNote.customer_ice}
        items={mergedItems}
        totalHt={deliveryNote.total_ht || (deliveryNote.total_ttc / 1.2)}
        totalTtc={deliveryNote.total_ttc}
        notes={deliveryNote.notes}
        status={deliveryNote.status}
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
