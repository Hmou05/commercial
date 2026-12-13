import { query } from "./db"

export async function bulkUpdateStatus(table: string, ids: (string | number)[], status: string) {
  try {
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(",")
    await query(`UPDATE ${table} SET status = $${ids.length + 1} WHERE id IN (${placeholders})`, [...ids, status])
    return { success: true, updated: ids.length }
  } catch (error) {
    console.error("Bulk update error:", error)
    throw error
  }
}

export async function bulkDelete(table: string, ids: (string | number)[]) {
  try {
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(",")
    await query(`DELETE FROM ${table} WHERE id IN (${placeholders})`, ids)
    return { success: true, deleted: ids.length }
  } catch (error) {
    console.error("Bulk delete error:", error)
    throw error
  }
}

export async function importCSV(table: string, data: Record<string, any>[]) {
  try {
    const results = []
    for (const row of data) {
      const keys = Object.keys(row)
      const values = Object.values(row)
      const placeholders = keys.map((_, i) => `$${i + 1}`).join(",")
      const columns = keys.join(",")

      const result = await query(
        `INSERT INTO ${table} (${columns}, created_at) VALUES (${placeholders}, NOW()) RETURNING id`,
        values,
      )
      results.push(result[0])
    }
    return { success: true, imported: results.length, ids: results.map((r: any) => r.id) }
  } catch (error) {
    console.error("Import error:", error)
    throw error
  }
}

export function exportToCSV(data: Record<string, any>[], filename: string) {
  if (data.length === 0) return

  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = row[header]
          if (value === null || value === undefined) return ""
          if (typeof value === "string" && value.includes(",")) return `"${value}"`
          return value
        })
        .join(","),
    ),
  ].join("\n")

  const blob = new Blob([csvContent], { type: "text/csv" })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${filename}_${new Date().toISOString().split("T")[0]}.csv`
  link.click()
  window.URL.revokeObjectURL(url)
}
