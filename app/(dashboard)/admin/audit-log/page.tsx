import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { query } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AuditLogClient } from "./audit-log-client"

async function getAuditLogs() {
  try {
    const logs = await query<any>(`
      SELECT
        al.id,
        al.table_name,
        al.record_id,
        al.operation,
        al.old_values,
        al.new_values,
        al.changed_by,
        u.username as changed_by_name,
        al.created_at as changed_at,
        al.ip_address,
        al.user_agent
      FROM audit_logs al
      LEFT JOIN appuser u ON al.changed_by = u.id
      ORDER BY al.created_at DESC
      LIMIT 500
    `)
    return logs || []
  } catch (error) {
    console.error("Error fetching audit logs:", error)
    return []
  }
}

export default async function AuditLogPage() {
  const session = await getSession()

  if (!session || session.role !== "ADMIN") {
    redirect("/dashboard")
  }

  const auditLogs = await getAuditLogs()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Audit Log</h1>
        <p className="text-muted-foreground">Track all system changes and user actions</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Audit Trail</CardTitle>
        </CardHeader>
        <CardContent>
          <AuditLogClient initialLogs={auditLogs} />
        </CardContent>
      </Card>
    </div>
  )
}
