"use client"

import html2canvas from "html2canvas"
import jsPDF from "jspdf"
import { useCallback, type RefObject } from "react"

/**
 * Snapshots a rendered A4 sheet into a paginated PDF: the element is
 * captured at 2x and the bitmap is sliced across as many A4 pages as it
 * needs, so long documents are not clipped.
 */
export async function downloadElementPdf(element: HTMLElement, fileName: string) {
  const canvas = await html2canvas(element, {
    scale: 2,
    logging: false,
    useCORS: true,
  })

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const pxPerMm = canvas.width / pageWidth
  const pageHeightPx = Math.floor(pageHeight * pxPerMm)

  let offset = 0
  let page = 0
  while (offset < canvas.height) {
    const sliceHeight = Math.min(pageHeightPx, canvas.height - offset)
    const slice = document.createElement("canvas")
    slice.width = canvas.width
    slice.height = sliceHeight
    const context = slice.getContext("2d")
    if (!context) break
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, slice.width, slice.height)
    context.drawImage(
      canvas,
      0,
      offset,
      canvas.width,
      sliceHeight,
      0,
      0,
      canvas.width,
      sliceHeight,
    )
    if (page > 0) pdf.addPage()
    pdf.addImage(slice.toDataURL("image/png"), "PNG", 0, 0, pageWidth, (sliceHeight / canvas.width) * pageWidth)
    offset += sliceHeight
    page += 1
  }

  pdf.save(fileName)
}

export function useDocumentPdf(target: RefObject<HTMLElement | null>) {
  const downloadPdf = useCallback(
    async (fileName: string) => {
      if (!target.current) return
      try {
        await downloadElementPdf(target.current, fileName)
      } catch (error) {
        console.error("Error generating PDF:", error)
      }
    },
    [target],
  )

  return { downloadPdf }
}
