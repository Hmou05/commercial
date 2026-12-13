import { query } from "@/lib/db"
import { WorkersClient } from "./workers-client"
import PageHeader from "@/components/layout/PageHeader"

export default async function WorkersPage() {
  const workers = await query(`SELECT * FROM workers ORDER BY first_name ASC`)
  return (
    <div className="space-y-6">
      <PageHeader title="Workers" description="Manage your workforce and their details" />
      <WorkersClient initialWorkers={workers} />
    </div>
  )
}
