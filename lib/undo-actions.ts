"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

interface AuditLog {
    table_name: string
    record_id: number
    operation: string
    old_values: any
    new_values: any
}

export async function undoDelete(tableName: string, recordId: number) {
    const session = await getSession()
    if (!session) {
        return { success: false, error: "Unauthorized" }
    }

    try {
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

        // 2. Prepare columns and values for re-insertion
        // We want to exclude any columns that might be handled by serial/default if we don't need them
        // but usually, we want to restore everything exactly as it was.
        const columns = Object.keys(data).filter(col => data[col] !== null)
        const placeholders = columns.map((_, i) => `$${i + 1}`).join(", ")
        const values = columns.map(col => data[col])

        // 3. Perform re-insertion
        await query(
            `INSERT INTO ${tableName} (${columns.join(", ")}) VALUES (${placeholders})`,
            values
        )

        // 4. Record the restoration in audit logs (will be triggered by DB)

        revalidatePath("/dashboard", "layout")

        return { success: true }
    } catch (error) {
        console.error(`Undo delete error for ${tableName}:`, error)
        return { success: false, error: `Failed to restore ${tableName}. It might already exist or satisfy a constraint.` }
    }
}
