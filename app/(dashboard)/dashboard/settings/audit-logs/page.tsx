import { getAuditLogs } from "./actions"
import { AuditLogsClient } from "./audit-logs-client"
import { Metadata } from "next"

export const metadata: Metadata = {
    title: "Logs d'audit | Gestion Commerciale",
    description: "Historique d'activité du système",
}

export default async function AuditLogsPage() {
    const logs = await getAuditLogs()

    return (
        <div className="container mx-auto py-6">
            <AuditLogsClient initialLogs={logs} />
        </div>
    )
}
