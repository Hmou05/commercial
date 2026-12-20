"use client"

import type { CSSProperties, RefObject } from "react"
import type { TemplateSpec } from "@/lib/document-templates"
import type { PrintDocumentData } from "@/lib/document-print-data"
import { blockRegistry } from "@/components/documents/print-blocks/registry"
import type { BlockProps } from "@/components/documents/print-blocks/shared"

interface TemplateDocumentPrintProps {
  spec: TemplateSpec
  data: PrintDocumentData
  /**
   * "sheet" (default): invisible on screen, lifted into the page by print
   * CSS. "inline": shown inside the page (payment receipts) but also
   * exposed to the print CSS.
   */
  mode?: "sheet" | "inline"
  /** Ref to the rendered sheet; the PDF snapshot targets it. */
  sheetRef?: RefObject<HTMLDivElement | null>
  /** Fixed id used by the detail pages to snapshot the print sheet. */
  id?: string
}

/**
 * Renders one template spec as an A4 print sheet. On screen the sheet sits
 * off-screen (so the PDF snapshot can read its layout) and only becomes
 * visible inside @media print through the `.print-only` rules in
 * app/globals.css.
 */
export function TemplateDocumentPrint({
  spec,
  data,
  mode = "sheet",
  sheetRef,
  id = "document-print-root",
}: TemplateDocumentPrintProps) {
  // Theme "sans" is Roboto (--font-print), "serif" is Source Serif 4.
  const fontClass = spec.theme.font === "sans" ? "font-print" : "font-serif"
  const style: CSSProperties & Record<string, string | number> = {
    width: "210mm",
    padding: `5mm ${spec.theme.marginMm}mm`,
    ["--tpl-accent"]: spec.theme.accent,
  }

  let className: string
  if (mode === "inline") {
    // In-page receipt: visible on screen (inline style overrides the
    // off-screen `.print-only` placement), still caught by print CSS.
    style.minHeight = "297mm"
    style.position = "relative"
    className = `print-only bg-white text-black ${fontClass} flex flex-col relative shadow-2xl print:shadow-none print:m-0 print:w-full`
  } else {
    className = `print-only flex flex-col bg-white text-black min-h-[297mm] ${fontClass}`
  }

  return (
    <div ref={sheetRef} id={id} className={className} style={style as CSSProperties}>
      {spec.blocks.map((block, index) => {
        const Renderer = blockRegistry[block.id]
        if (!Renderer) return null
        const props: BlockProps = { data, theme: spec.theme, options: block.options ?? {} }
        return <Renderer key={`${block.id}-${index}`} {...props} />
      })}
    </div>
  )
}
