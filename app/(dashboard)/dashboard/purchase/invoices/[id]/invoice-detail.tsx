"use client"

import { ArrowLeft, FileText, DollarSign, Truck } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime } from "@/lib/date-utils"

interface InvoiceDetailProps {
  invoice: any
}

export function SupplierInvoiceDetail({ invoice }: InvoiceDetailProps) {
  const isPaid = invoice.status === "paid"
  const items = invoice.items || invoice.products || []
  const balance = invoice.total_ttc - invoice.amount_paid

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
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
          <Button variant="outline" size="sm">
            <FileText className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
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

      <Card>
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
              {items.map((item: any, index: number) => (
                <TableRow key={item.id}>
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
        <Card>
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
    </div>
  )
}
