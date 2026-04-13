import { Metadata } from "next"
import { ReportsClient } from "./reports-client"

export const metadata: Metadata = {
    title: "Reports | Dashboard",
    description: "Financial reports and analytics",
}

export default function ReportsPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Reports</h2>
            </div>
            <ReportsClient />
        </div>
    )
}
