"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowRight } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"
import {
  createInvoiceFromDeliveryNote,
} from "@/app/(dashboard)/dashboard/sales/invoices/actions"
import {
  createDeliveryNoteFromQuote,
} from "@/app/(dashboard)/dashboard/sales/delivery-notes/actions"

interface ConvertDocumentDialogProps {
  documentId: number
  documentType: "QUOTE" | "DELIVERY_NOTE" | "ORDER_NOTE"
  targetDocumentType: "DELIVERY_NOTE" | "INVOICE"
  products: any[]
  customerName?: string
}

export function ConvertDocumentDialog({
  documentId,
  documentType,
  targetDocumentType,
  products,
  customerName,
}: ConvertDocumentDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [selectedItems, setSelectedItems] = useState<string[]>(products.map((p) => p.id))
  const [isLoading, setIsLoading] = useState(false)
  const [showErrorDialog, setShowErrorDialog] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  async function handleConvert() {
    setIsLoading(true)
    try {
      if (documentType === "QUOTE" && targetDocumentType === "DELIVERY_NOTE") {
        const result = await createDeliveryNoteFromQuote(documentId, "", selectedItems.map(Number))
        if (result.success) {
          setOpen(false)
          router.push(`/dashboard/sales/delivery-notes/${result.id}`)
          router.refresh()
        }
      } else if (documentType === "DELIVERY_NOTE" && targetDocumentType === "INVOICE") {
        const result = await createInvoiceFromDeliveryNote(documentId, selectedItems.map(Number))
        if (result.success) {
          setOpen(false)
          router.push(`/dashboard/sales/invoices/${result.id}`)
          router.refresh()
        }
      }
    } catch (error: any) {
      console.error("Error converting document:", error)
      setErrorMessage(error.message || "Failed to convert document. Please try again.")
      setShowErrorDialog(true)
    } finally {
      setIsLoading(false)
    }
  }

  const getDocumentLabel = (type: string) => {
    const labels: Record<string, string> = {
      QUOTE: "Quote",
      DELIVERY_NOTE: "Delivery Note",
      INVOICE: "Invoice",
      ORDER_NOTE: "Order Note",
    }
    return labels[type] || type
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <ArrowRight className="mr-2 h-4 w-4" />
            Convert to {getDocumentLabel(targetDocumentType)}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              Convert {getDocumentLabel(documentType)} to {getDocumentLabel(targetDocumentType)}
            </DialogTitle>
            <DialogDescription>
              {customerName && (
                <p className="mb-2">
                  For: <span className="font-medium">{customerName}</span>
                </p>
              )}
              Select which line items to include in the new document
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {products.map((product) => (
              <div key={product.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                <Checkbox
                  id={product.id}
                  checked={selectedItems.includes(product.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedItems([...selectedItems, product.id])
                    } else {
                      setSelectedItems(selectedItems.filter((id) => id !== product.id))
                    }
                  }}
                  className="mt-1"
                />
                <div className="flex-1 min-w-0">
                  <label htmlFor={product.id} className="text-sm font-medium cursor-pointer block">
                    {product.product_name}
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Qty: {product.qte} × {product.price} = {product.total_amount}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConvert} disabled={isLoading || selectedItems.length === 0}>
              {isLoading ? "Converting..." : "Convert"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conversion Failed</AlertDialogTitle>
            <AlertDialogDescription>
              {errorMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowErrorDialog(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
