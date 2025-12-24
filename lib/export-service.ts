"use server"

export async function exportToCSV(data: any[], filename: string): Promise<string> {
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

export async function exportToExcel(data: any[], filename: string) {
  // For now, we'll use CSV format which Excel can open
  // In a real implementation, you would use a library like xlsx
  return exportToCSV(data, filename)
}

export async function generatePDF(html: string): Promise<Blob> {
  // This is a placeholder - in production, you would use a library like puppeteer or jsPDF
  // For now, we'll return the HTML as a blob
  return new Blob([html], { type: "text/html" })
}
