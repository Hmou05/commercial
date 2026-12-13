export interface SearchOptions {
  query: string
  fields: string[]
  filters?: Record<string, any>
}

export function buildSearchQuery(options: SearchOptions): { sql: string; params: any[] } {
  const { query, fields, filters = {} } = options
  let sql = ""
  const params: any[] = []

  // Build WHERE clause for search query
  const searchConditions = fields.map((field, idx) => {
    params.push(`%${query}%`)
    return `${field} ILIKE $${params.length}`
  })

  sql = searchConditions.length > 0 ? `(${searchConditions.join(" OR ")})` : ""

  // Add filter conditions
  const filterConditions: string[] = []
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== "") {
      if (typeof value === "string") {
        params.push(`%${value}%`)
        filterConditions.push(`${key} ILIKE $${params.length}`)
      } else if (typeof value === "number") {
        params.push(value)
        filterConditions.push(`${key} = $${params.length}`)
      } else if (Array.isArray(value)) {
        params.push(...value)
        const placeholders = value.map((_, idx) => `$${params.length - value.length + idx + 1}`).join(", ")
        filterConditions.push(`${key} IN (${placeholders})`)
      }
    }
  })

  if (sql && filterConditions.length > 0) {
    sql = `(${sql}) AND (${filterConditions.join(" AND ")})`
  } else if (filterConditions.length > 0) {
    sql = filterConditions.join(" AND ")
  }

  return {
    sql: sql ? `WHERE ${sql}` : "",
    params,
  }
}

export function applySort(query: string, sortBy?: string, sortOrder: "ASC" | "DESC" = "ASC"): string {
  if (!sortBy) return query

  if (query.includes("ORDER BY")) {
    return query.replace(/ORDER BY .*/i, `ORDER BY ${sortBy} ${sortOrder}`)
  }

  return `${query} ORDER BY ${sortBy} ${sortOrder}`
}

export function applyPagination(query: string, page = 1, pageSize = 10): string {
  const offset = (page - 1) * pageSize
  return `${query} LIMIT ${pageSize} OFFSET ${offset}`
}
