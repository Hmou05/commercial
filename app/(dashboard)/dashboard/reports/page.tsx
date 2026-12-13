import { Metadata } from "next"
import { ReportsClient } from "./reports-client"
import PageHeader from "@/components/layout/PageHeader"

export const metadata: Metadata = {
    title: "Reports | Dashboard",
    description: "Rapports financiers et analyses",
}

export default function ReportsPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <PageHeader title="Rapports" description="Rapports financiers et analyses" />
            <ReportsClient />
        </div>
    )
}
