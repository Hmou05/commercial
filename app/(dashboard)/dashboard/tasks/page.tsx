import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { TaskManagementClient } from "./tasks-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function TasksPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Task Management" description="Manage and track tasks across your organization" />

      <Suspense fallback={<div>Loading...</div>}>
        <TaskManagementClient userId={session.id} />
      </Suspense>
    </div>
  )
}
