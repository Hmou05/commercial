import { query } from "@/lib/db"
import { WorkersClient } from "./workers-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function WorkersPage() {
  const workers = await query(`SELECT * FROM workers ORDER BY first_name ASC`)
  return (
    <div className="space-y-6">
      <PageHeader title="Workers / HR" description="Manage your workforce, salaries, and roles." />
      <WorkersClient initialWorkers={workers} />
    </div>
  )
}
