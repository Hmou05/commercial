import { query } from "./db"

export interface AuditEntry {
  id: number
  table_name: string
  record_id: string
  operation: "INSERT" | "UPDATE" | "DELETE"
  old_values?: Record<string, any>
  new_values?: Record<string, any>
  changed_by: string
  changed_by_name?: string
  changed_at: string
  ip_address?: string
}

export async function logAuditEntry(
  tableName: string,
  recordId: string,
  operation: "INSERT" | "UPDATE" | "DELETE",
  userId: string,
  newValues?: Record<string, any>,
  oldValues?: Record<string, any>,
  ipAddress?: string,
): Promise<void> {
  try {
    await query(
      `
      INSERT INTO audit_logs (
        table_name, record_id, operation, old_values, new_values,
        changed_by, ip_address, changed_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, NOW()
      )
    `,
      [
        tableName,
        recordId,
        operation,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        userId,
        ipAddress,
      ],
    )
  } catch (error) {
    console.error("Error logging audit entry:", error)
  }
}

export async function getAuditHistory(tableName?: string, recordId?: string): Promise<AuditEntry[]> {
  try {
    let sql = `
      SELECT
        al.id,
        al.table_name,
        al.record_id,
        al.operation,
        al.old_values,
        al.new_values,
        al.changed_by,
        u.username as changed_by_name,
        al.changed_at,
        al.ip_address
      FROM audit_logs al
      LEFT JOIN appuser u ON al.changed_by = u.id
      WHERE 1=1
    `

    const params: any[] = []

    if (tableName) {
      params.push(tableName)
      sql += ` AND al.table_name = $${params.length}`
    }

    if (recordId) {
      params.push(recordId)
      sql += ` AND al.record_id = $${params.length}`
    }

    sql += ` ORDER BY al.changed_at DESC LIMIT 100`

    const results = await query<AuditEntry>(sql, params)
    return results || []
  } catch (error) {
    console.error("Error fetching audit history:", error)
    return []
  }
}

export function formatAuditChange(oldValue: any, newValue: any): string {
  if (oldValue === newValue) return "No change"

  const oldStr = oldValue === null ? "empty" : String(oldValue)
  const newStr = newValue === null ? "empty" : String(newValue)

  return `${oldStr} → ${newStr}`
}
