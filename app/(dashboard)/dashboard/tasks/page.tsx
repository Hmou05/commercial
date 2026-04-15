import { query } from "@/lib/db"
import { TasksBoard } from "./tasks-board"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function TasksPage() {
  const tasks = await query(`
    SELECT t.*, w.first_name || ' ' || w.last_name as worker_name 
    FROM tasks t 
    LEFT JOIN workers w ON t.worker_id = w.id
    ORDER BY t.position_index ASC
  `)
  const workers = await query(`SELECT id, first_name || ' ' || last_name as name FROM workers WHERE status = 'active'`)

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] space-y-4">
      <PageHeader title="Task Board" description="Kanban project management" />
      <TasksBoard initialTasks={tasks} workers={workers} />
    </div>
  )
}
