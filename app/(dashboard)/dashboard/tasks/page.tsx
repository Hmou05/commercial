import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { TaskManagementClient } from "./tasks-client"

export default async function TasksPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Task Management</h1>
        <p className="text-muted-foreground">Manage and track tasks across your organization</p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <TaskManagementClient userId={session.id} />
      </Suspense>
    </div>
  )
}
