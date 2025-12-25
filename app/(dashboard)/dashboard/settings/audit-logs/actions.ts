"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function getAuditLogs() {
    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
        throw new Error("Unauthorized")
    }

    try {
        const logs = await query(`
      SELECT 
        al.*,
        u.first_name,
        u.last_name,
        u.username
      FROM audit_logs al
      LEFT JOIN appuser u ON al.changed_by = u.id
      ORDER BY al.changed_at DESC
      LIMIT 1000
    `)

        return logs as any[]
    } catch (error) {
        console.error("Get audit logs error:", error)
        return []
    }
}
