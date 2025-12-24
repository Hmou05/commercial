import type { Worker } from "@/lib/types"
import { query } from "@/lib/db"

import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { WorkersClient } from "./workers-client"



async function getWorkers() {
  const workers = await query<Worker>(`
    SELECT * FROM workers
    ORDER BY last_name, first_name
  `)
  return workers
}

export default async function WorkersPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const workers = await getWorkers()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Workers</h1>
        <p className="text-muted-foreground">Manage employees and their information</p>
      </div>
      <WorkersClient workers={workers} />
    </div>
  )
}
