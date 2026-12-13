import PageHeader from "@/components/layout/PageHeader"
import { getAuditLogs } from "./actions"
import { AuditLogsClient } from "./audit-logs-client"

export default async function AuditLogsPage() {
    const logs = await getAuditLogs()

    return (
        <div className="container mx-auto py-6">
            <PageHeader title="Logs d'audit" description="Historique d'activité du système" />
            <AuditLogsClient initialLogs={logs} />
        </div>
    )
}
