export interface ExportOptions {
  data: Record<string, any>[]
  filename: string
  format: "csv" | "json" | "xlsx"
  columns?: string[]
}

export function exportToCSV(options: ExportOptions) {
  const { data, filename, columns } = options

  if (data.length === 0) return

  // Determine columns
  const cols = columns || Object.keys(data[0])

  // Create CSV header
  const headers = cols.join(",")

  // Create CSV rows
  const rows = data.map((row) =>
    cols
      .map((col) => {
        const value = row[col]
        if (value === null || value === undefined) return ""
        if (typeof value === "string" && (value.includes(",") || value.includes('"') || value.includes("\n"))) {
          return `"${value.replace(/"/g, '""')}"`
        }
        return value
      })
      .join(","),
  )

  const csv = [headers, ...rows].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  downloadFile(blob, `${filename}.csv`)
}

export function exportToJSON(options: ExportOptions) {
  const { data, filename, columns } = options

  let exportData = data
  if (columns) {
    exportData = data.map((row) => {
      const filtered: Record<string, any> = {}
      columns.forEach((col) => {
        filtered[col] = row[col]
      })
      return filtered
    })
  }

  const json = JSON.stringify(exportData, null, 2)
  const blob = new Blob([json], { type: "application/json;charset=utf-8;" })
  downloadFile(blob, `${filename}.json`)
}

export function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function formatDataForExport(data: any[], dateFields: string[] = []): Record<string, any>[] {
  return data.map((item) => {
    const formatted: Record<string, any> = {}
    Object.entries(item).forEach(([key, value]) => {
      if (dateFields.includes(key) && value) {
        formatted[key] = new Date(value as string).toLocaleDateString("en-US")
      } else if (typeof value === "number") {
        formatted[key] = Number.isFinite(value) ? value : ""
      } else {
        formatted[key] = value || ""
      }
    })
    return formatted
  })
}
