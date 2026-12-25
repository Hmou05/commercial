import type { TemplateTheme } from "@/lib/document-templates"
import { DEFAULT_HEADER_COLOR } from "@/lib/document-templates"
import type { PrintDocumentData } from "@/lib/document-print-data"

export interface BlockProps {
  data: PrintDocumentData
  theme: TemplateTheme
  options: Record<string, unknown>
}

/** Option reader: registry defaults are merged at parse time, so the
 *  fallback here only covers options added later. */
export function opt<T>(options: Record<string, unknown>, key: string, fallback: T): T {
  const value = options[key]
  return value === undefined || value === null ? fallback : (value as T)
}

/**
 * Mixes percent of a hex color into white: tint("#20603A", 10) gives the
 * pale band background of the reference invoice. Computed in JS (not
 * color-mix) so the PDF snapshot and window.print always see a concrete
 * #rrggbb.
 */
export function tint(hex: string, percent: number): string {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex)
  if (!match) return hex
  const rgb = parseInt(match[1], 16)
  const mix = (channel: number) =>
    Math.round(
      255 -
        (255 - channel) * (Math.min(100, Math.max(0, percent)) / 100),
    )
  const red = mix((rgb >> 16) & 255)
  const green = mix((rgb >> 8) & 255)
  const blue = mix(rgb & 255)
  return `#${((red << 16) | (green << 8) | blue).toString(16).padStart(6, "0")}`
}

/** Structural dark tone: table header, dividers, footer bar. */
export function headerColor(theme: TemplateTheme): string {
  return theme.header || DEFAULT_HEADER_COLOR
}

/** Document number, optionally suffixed with the document's year (/2025). */
export function displayNumber(data: PrintDocumentData, options: Record<string, unknown>): string {
  const year = data.date ? new Date(data.date).getFullYear() : ""
  const suffix = opt(options, "showYearSuffix", false) && year ? `/${year}` : ""
  return `${data.number}${suffix}`
}
