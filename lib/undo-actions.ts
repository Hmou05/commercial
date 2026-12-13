"use server"

import { queryOne, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface AuditLog {
    table_name: string
    record_id: number
    operation: string
    old_values: any
    new_values: any
}

// Only these tables may ever be restored. Anything else is rejected,
// regardless of client input.
const RESTORABLE_TABLES = new Set([
    "appuser",
    "customers",
    "suppliers",
    "products",
])

export async function undoDelete(tableName: string, recordId: number) {
    const session = await getSession()
    if (!session) {
        return { success: false, error: "Unauthorized" }
    }

    if (!RESTORABLE_TABLES.has(tableName) || !Number.isInteger(recordId) || recordId <= 0) {
        return { success: false, error: "This table does not support undo." }
    }

    try {
        return await withTransaction(async () => {
            // 1. Fetch the latest DELETE log for this record
            const log = await queryOne<AuditLog>(
                `
      SELECT * FROM audit_logs
      WHERE table_name = $1 AND record_id = $2 AND operation = 'DELETE'
      ORDER BY created_at DESC
      LIMIT 1
    `,
                [tableName, recordId]
            )

            if (!log || !log.old_values) {
                return { success: false, error: "Deletion log not found" }
            }

            const data = log.old_values

            // 2. Prepare columns and values for re-insertion.
            // Columns are derived from the row snapshot that the DB audit
            // trigger stored — never from client input.
            const columns = Object.keys(data).filter(col => data[col] !== null && col !== "id")
            await queryOne(
                `INSERT INTO ${tableName} (id, ${columns.join(", ")}) VALUES ($1, ${columns.map((_, i) => `$${i + 2}`).join(", ")}) ON CONFLICT (id) DO NOTHING`,
                [recordId, ...columns.map(col => data[col])]
            )

            // 3. Advance the table's id sequence past the restored id so the
            // next insert cannot collide on the primary key.
            await queryOne(
                `SELECT setval(pg_get_serial_sequence($1, 'id'),
                   GREATEST((SELECT COALESCE(MAX(id), 0) + 1 FROM ${tableName}), $2, 1), false)`,
                [tableName, recordId]
            )

            // 4. Record the restoration in audit logs (will be triggered by DB)

            revalidatePath("/dashboard", "layout")

            return { success: true }
        })
    } catch (error) {
        console.error(`Undo delete error for ${tableName}:`, error)
        return { success: false, error: `Failed to restore ${tableName}. It might already exist or satisfy a constraint.` }
    }
}
