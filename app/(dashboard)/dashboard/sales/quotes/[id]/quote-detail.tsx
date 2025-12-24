"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Printer } from "lucide-react"
import { toast } from "sonner"
import type { Quote, QuoteItem } from "@/lib/types"
import { updateQuoteStatus } from "../actions"
import { createDeliveryNoteFromQuote } from "../../delivery-notes/actions"
import { FileBox } from "lucide-react"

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
  draft: "bg-gray-100 text-gray-800",
  accepted: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
}

export function QuoteDetail({ quote, products }: QuoteDetailProps) {
  const router = useRouter()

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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">{quote.quote_number}</h1>
            <p className="text-muted-foreground">Created on {new Date(quote.created_at).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={statusColors[quote.status]} variant="secondary">
            {quote.status.toUpperCase()}
          </Badge>
          <Button variant="outline" size="sm">
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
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
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Line Items</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price HT</TableHead>
                <TableHead className="text-right">Price TTC</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Tax Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.order_no}</TableCell>
                  <TableCell className="font-medium">{item.product_name}</TableCell>
                  <TableCell className="text-right font-mono">{item.qty}</TableCell>
                  <TableCell className="text-right font-mono">{item.price.toFixed(2)}</TableCell>
                  <TableCell className="text-right font-mono">
                    {(item.price * (1 + (quote.tax_rate || 0) / 100)).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium">{item.total.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">{quote.tax_rate}%</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-6 flex justify-end">
            <div className="w-72 space-y-2 border-t pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal (HT):</span>
                <span>{quote.total_ht.toLocaleString("en-US", { style: "currency", currency: "MAD" })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Tax {quote.tax_name ? `(${quote.tax_name} - ${quote.tax_rate}%)` : ""}:
                </span>
                <span>
                  {((quote.total_ttc - quote.total_ht)).toLocaleString("en-US", { style: "currency", currency: "MAD" })}
                </span>
              </div>
              <div className="flex justify-between text-xl font-bold border-t pt-2 mt-2">
                <span>Total:</span>
                <span>{quote.total_ttc.toLocaleString("en-US", { style: "currency", currency: "MAD" })}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
