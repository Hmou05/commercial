import { jsPDF } from "jspdf"
import "jspdf-autotable"

export interface PDFExportOptions {
  fileName: string
  title: string
  companyName?: string
  companyAddress?: string
  companyPhone?: string
  companyEmail?: string
  documentNumber: string
  documentDate: string
  documentType: "INVOICE" | "QUOTE" | "DELIVERY_NOTE" | "CREDIT_NOTE"
  recipientName: string
  recipientEmail?: string
  recipientPhone?: string
  recipientAddress?: string
  items: Array<{
    description: string
    quantity: number
    unitPrice: number
    netAmount: number
    taxAmount: number
    totalAmount: number
  }>
  subtotal: number
  taxTotal: number
  total: number
  notes?: string
  terms?: string
}

export async function generatePDF(options: PDFExportOptions): Promise<Blob> {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 15
  let yPosition = margin

  if (options.companyName) {
    doc.setFontSize(16)
    doc.setFont("helvetica", "bold")
    doc.text(options.companyName, margin, yPosition)
    yPosition += 8

    doc.setFontSize(10)
    doc.setFont("helvetica", "normal")
    if (options.companyAddress) {
      doc.text(options.companyAddress, margin, yPosition)
      yPosition += 5
    }
    if (options.companyPhone) {
      doc.text(`Phone: ${options.companyPhone}`, margin, yPosition)
      yPosition += 5
    }
    if (options.companyEmail) {
      doc.text(`Email: ${options.companyEmail}`, margin, yPosition)
      yPosition += 5
    }
  }

  yPosition += 5

  doc.setFontSize(14)
  doc.setFont("helvetica", "bold")
  doc.text(options.title, margin, yPosition)
  yPosition += 8

  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.text(`Document #: ${options.documentNumber}`, margin, yPosition)
  yPosition += 5
  doc.text(`Date: ${options.documentDate}`, margin, yPosition)
  yPosition += 8

  doc.setFont("helvetica", "bold")
  doc.text("Bill To:", margin, yPosition)
  yPosition += 5

  doc.setFont("helvetica", "normal")
  doc.text(options.recipientName, margin, yPosition)
  yPosition += 4
  if (options.recipientAddress) {
    doc.text(options.recipientAddress, margin, yPosition)
    yPosition += 4
  }
  if (options.recipientPhone) {
    doc.text(options.recipientPhone, margin, yPosition)
    yPosition += 4
  }
  if (options.recipientEmail) {
    doc.text(options.recipientEmail, margin, yPosition)
    yPosition += 4
  }

  yPosition += 5

  const tableColumns = ["Description", "Qty", "Unit Price", "Net", "Tax", "Total"]
  const tableData = options.items.map((item) => [
    item.description,
    item.quantity.toString(),
    `${item.unitPrice.toFixed(2)}`,
    `${item.netAmount.toFixed(2)}`,
    `${item.taxAmount.toFixed(2)}`,
    `${item.totalAmount.toFixed(2)}`,
  ])
    ; (doc as any).autoTable({
      columns: tableColumns,
      body: tableData,
      startY: yPosition,
      margin: margin,
      theme: "grid",
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      bodyStyles: {
        textColor: [0, 0, 0],
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245],
      },
    })

  yPosition = (doc as any).lastAutoTable.finalY + 10

  const totalX = pageWidth - margin - 50
  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)

  doc.text("Subtotal:", totalX, yPosition)
  doc.text(`${options.subtotal.toFixed(2)}`, pageWidth - margin, yPosition, { align: "right" })
  yPosition += 6

  doc.text("Tax:", totalX, yPosition)
  doc.text(`${options.taxTotal.toFixed(2)}`, pageWidth - margin, yPosition, { align: "right" })
  yPosition += 6

  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.text("Total:", totalX, yPosition)
  doc.text(`${options.total.toFixed(2)}`, pageWidth - margin, yPosition, { align: "right" })

  yPosition += 10

  if (options.notes || options.terms) {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)

    if (options.notes) {
      doc.text("Notes:", margin, yPosition)
      yPosition += 4
      const noteLines = doc.splitTextToSize(options.notes, pageWidth - 2 * margin)
      doc.text(noteLines, margin, yPosition)
      yPosition += noteLines.length * 4 + 4
    }

    if (options.terms) {
      doc.text("Terms & Conditions:", margin, yPosition)
      yPosition += 4
      const termLines = doc.splitTextToSize(options.terms, pageWidth - 2 * margin)
      doc.text(termLines, margin, yPosition)
    }
  }

  doc.setFontSize(8)
  doc.setTextColor(128, 128, 128)
  doc.text(`Generated on ${new Date().toLocaleString()}`, margin, pageHeight - 10)

  return doc.output("blob")
}

export async function exportInvoicePDF(invoice: any): Promise<Blob> {
  const items = (invoice.products || []).map((product: any) => ({
    description: product.product_name,
    quantity: product.qte,
    unitPrice: product.price,
    netAmount: product.net_amount,
    taxAmount: product.tax_amount,
    totalAmount: product.total_amount,
  }))

  return generatePDF({
    fileName: `invoice-${invoice.invoice_number}.pdf`,
    title: `INVOICE`,
    companyName: "Your Company Name", // Should come from settings
    companyAddress: "Company Address", // Should come from settings
    companyPhone: "Company Phone", // Should come from settings
    companyEmail: "company@email.com", // Should come from settings
    documentNumber: `INV-${invoice.invoice_number}`,
    documentDate: new Date(invoice.created_at).toLocaleDateString(),
    documentType: "INVOICE",
    recipientName: invoice.customer_name,
    recipientEmail: invoice.customer_email,
    recipientPhone: invoice.customer_phone,
    recipientAddress: invoice.customer_address,
    items,
    subtotal: items.reduce((sum: number, item: any) => sum + item.netAmount, 0),
    taxTotal: items.reduce((sum: number, item: any) => sum + item.taxAmount, 0),
    total: invoice.totalamount,
  })
}

export async function downloadPDF(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
