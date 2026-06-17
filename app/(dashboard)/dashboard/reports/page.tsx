import { Metadata } from "next"
import { ReportsClient } from "./reports-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

export const metadata: Metadata = {
    title: "Reports | Dashboard",
    description: "Financial reports and analytics",
}

export default async function ReportsPage() {
    await requirePermission("view_reports")
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <PageHeader title="Reports" description="Financial reports and analytics" />
            <ReportsClient />
        </div>
    )
}
