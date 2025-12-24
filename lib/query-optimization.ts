export function buildOptimizedQuery(
  baseQuery: string,
  pagination?: { page: number; limit: number },
  sort?: { field: string; order: "ASC" | "DESC" },
): string {
  let query = baseQuery

  if (sort) {
    query += ` ORDER BY ${sort.field} ${sort.order}`
  }

  if (pagination) {
    const offset = (pagination.page - 1) * pagination.limit
    query += ` LIMIT ${pagination.limit} OFFSET ${offset}`
  }

  return query
}

export function createSelectiveFieldQuery(table: string, fields: string[], where?: string): string {
  const fieldList = fields.join(", ")
  let query = `SELECT ${fieldList} FROM ${table}`

  if (where) {
    query += ` WHERE ${where}`
  }

  return query
}

export function buildBatchQuery<T>(table: string, ids: string[], idField = "id"): string {
  const placeholders = ids.map((_, i) => `$${i + 1}`).join(", ")
  return `SELECT * FROM ${table} WHERE ${idField} IN (${placeholders})`
}
