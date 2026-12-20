import type { TemplateTheme } from "@/lib/document-templates"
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

/** Document number, optionally suffixed with the document's year (/2025). */
export function displayNumber(data: PrintDocumentData, options: Record<string, unknown>): string {
  const year = data.date ? new Date(data.date).getFullYear() : ""
  const suffix = opt(options, "showYearSuffix", false) && year ? `/${year}` : ""
  return `${data.number}${suffix}`
}
