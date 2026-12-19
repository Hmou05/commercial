"use client"

import { formatCurrency } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Printer, FileBox } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"
import type { Quote, QuoteItem } from "@/lib/types"
import { updateQuoteStatus } from "../actions"
import { DocumentPrintTemplate } from "@/components/documents/document-print-template"
import { mergeDocumentItems } from "@/lib/document-utils"
import { DocumentLineItems } from "@/components/documents/document-line-items"
import { useEffect, useState, useMemo } from "react"
import { generateDocumentPDF } from "@/lib/pdf-utils"
import { Download } from "lucide-react"

interface QuoteWithDetails extends Quote {
  customer_name: string
  customer_phone: string | null
  customer_email: string | null
  customer_address: string | null
  customer_ice: string | null
  tax_name?: string
  tax_rate?: number
}

interface QuoteItemWithDetails extends QuoteItem {
  product_name: string
}

interface QuoteDetailProps {
  quote: QuoteWithDetails
  products: QuoteItemWithDetails[]
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 dark:bg-neutral-500/15 dark:text-neutral-300",
  accepted: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-400",
  rejected: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-400",
}

export function QuoteDetail({ quote, products }: QuoteDetailProps) {
  const router = useRouter()
  const [companyInfo, setCompanyInfo] = useState<any>(null)

  const { mergedItems } = useMemo(() => mergeDocumentItems(products), [products])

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



  async function handleStatusChange(status: string) {
    const result = await updateQuoteStatus(quote.id, status)
    if (result.success) {
      toast.success("Status updated")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to update status")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">{quote.quote_number}</h1>
            <p className="text-muted-foreground">Created on {format(new Date(quote.created_at), "dd/MM/yyyy")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={statusColors[quote.status]} variant="secondary">
            {quote.status.toUpperCase()}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateDocumentPDF({
              type: "QUOTE",
              number: String(quote.quote_number),
              date: quote.created_at,
              partnerName: quote.customer_name,
              partnerAddress: quote.customer_address,
              partnerPhone: quote.customer_phone,
              partnerEmail: quote.customer_email,
              partnerIce: quote.customer_ice,
              items: mergedItems,
              totalHt: quote.total_ht,
              totalTtc: quote.total_ttc,
              notes: quote.notes,
              company: companyInfo
            })}
          >
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 no-print">
        <Card>
          <CardHeader>
            <CardTitle>Customer Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="font-medium">{quote.customer_name}</p>
            {quote.customer_phone && <p className="text-sm text-muted-foreground">{quote.customer_phone}</p>}
            {quote.customer_email && <p className="text-sm text-muted-foreground">{quote.customer_email}</p>}
            {quote.customer_address && <p className="text-sm text-muted-foreground">{quote.customer_address}</p>}
            {quote.customer_ice && <p className="text-sm text-muted-foreground">ICE: {quote.customer_ice}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {quote.status === "draft" && (
              <>
                <Button variant="default" onClick={() => handleStatusChange("accepted")}>
                  Accept
                </Button>
                <Button variant="destructive" onClick={() => handleStatusChange("rejected")}>
                  Reject
                </Button>
              </>
            )}
            {quote.status === "accepted" && (
              <Button
                variant="default"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={async () => {
                  try {
                    const { createDeliveryNoteFromQuote } = await import("../../delivery-notes/actions")
                    const result = await createDeliveryNoteFromQuote(quote.id)
                    if (result.success) {
                      toast.success("Converted to Delivery Note")
                      router.push(`/dashboard/sales/delivery-notes/${result.id}`)
                    } else {
                      toast.error(result.error || "Conversion failed")
                    }
                  } catch (err) {
                    toast.error("Failed to convert")
                  }
                }}
              >
                <FileBox className="mr-2 h-4 w-4" />
                Convert to Delivery Note
              </Button>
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

          <div className="mt-6 flex justify-end">
            <div className="w-72 space-y-2 border-t pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal (HT):</span>
                <span>{formatCurrency(quote.total_ht)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Tax {quote.tax_name ? `(${quote.tax_name} - ${quote.tax_rate}%)` : ""}:
                </span>
                <span>
                  {formatCurrency(((quote.total_ttc - quote.total_ht)))}
                </span>
              </div>
              <div className="flex justify-between text-xl font-bold border-t pt-2 mt-2">
                <span>Total:</span>
                <span>{formatCurrency(quote.total_ttc)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* A4 Print Template */}
      <DocumentPrintTemplate
        type="QUOTE"
        number={String(quote.quote_number)}
        date={quote.created_at}
        partnerName={quote.customer_name}
        partnerAddress={quote.customer_address}
        partnerPhone={quote.customer_phone}
        partnerEmail={quote.customer_email}
        partnerIce={quote.customer_ice}
        items={mergedItems}
        totalHt={quote.total_ht}
        totalTtc={quote.total_ttc}
        taxRate={quote.tax_rate}
        taxName={quote.tax_name}
        notes={quote.notes}
        status={quote.status}
        company={companyInfo}
      />


    </div>
  )
}
