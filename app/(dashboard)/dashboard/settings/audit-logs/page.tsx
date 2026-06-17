import PageHeader from "@/components/layout/PageHeader"
import { getAuditLogs } from "./actions"
import { AuditLogsClient } from "./audit-logs-client"
import { requirePermission } from "@/lib/auth"

export default async function AuditLogsPage() {
    const session = await requirePermission("manage_settings")
    const logs = await getAuditLogs()

    return (
        <div className="container mx-auto py-6">
            <PageHeader title="Logs d'audit" description="Historique d'activité du système" />
            <AuditLogsClient initialLogs={logs} />
        </div>
    )
}
