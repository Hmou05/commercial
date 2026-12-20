/**
 * CSV export helper for app/(dashboard)/api/export/[type]/route.ts.
 *
 * PDF production moved to the print blocks plus hooks/use-document-pdf
 * (snapshot of the rendered template sheet); the previous placeholder
 * generatePDF and the hand-drawn jsPDF exports are gone.
 */

export function exportToCSV(data: Record<string, unknown>[]): string {
  if (data.length === 0) return ""

  const headers = Object.keys(data[0])
  const csvRows = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = row[header]
          const escaped = String(value).replace(/"/g, '""')
          return `"${escaped}"`
        })
        .join(","),
    ),
  ]

  return csvRows.join("\n")
}
