"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, Check, Clock, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/date-utils"
import { TaskDialog } from "./task-dialog"
import type { Task } from "@/lib/types"

interface TaskManagementClientProps {
  userId: string
}

export function TaskManagementClient({ userId }: TaskManagementClientProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [filter, setFilter] = useState<string>("ALL")

  useEffect(() => {
    loadTasks()
  }, [])

  async function loadTasks() {
    setLoading(true)
    try {
      const response = await fetch("/api/tasks")
      const data = await response.json()
      if (data.success) {
        setTasks(data.data || [])
      }
    } catch (error) {
      console.error("Error loading tasks:", error)
    }
    setLoading(false)
  }

  function getPriorityColor(priority: string) {
    switch (priority) {
      case "URGENT":
        return "destructive"
      case "HIGH":
        return "default"
      case "MEDIUM":
        return "secondary"
      case "LOW":
        return "outline"
      default:
        return "outline"
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case "COMPLETED":
        return <Check className="h-4 w-4 text-green-600" />
      case "IN_PROGRESS":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "PENDING":
        return <AlertCircle className="h-4 w-4 text-orange-600" />
      default:
        return null
    }
  }

  const filteredTasks = tasks.filter((task) => {
    if (filter === "ALL") return true
    if (filter === "MY_TASKS") return task.assigned_to === userId
    return task.status === filter
  })

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            <Button variant={filter === "ALL" ? "default" : "outline"} size="sm" onClick={() => setFilter("ALL")}>
              All Tasks
            </Button>
            <Button
              variant={filter === "MY_TASKS" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("MY_TASKS")}
            >
              My Tasks
            </Button>
            <Button
              variant={filter === "PENDING" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("PENDING")}
            >
              Pending
            </Button>
            <Button
              variant={filter === "IN_PROGRESS" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("IN_PROGRESS")}
            >
              In Progress
            </Button>
            <Button
              variant={filter === "COMPLETED" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("COMPLETED")}
            >
              Completed
            </Button>
          </div>
          <Button
            onClick={() => {
              setSelectedTask(null)
              setDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
        </div>

        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Task</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    Loading tasks...
                  </TableCell>
                </TableRow>
              ) : filteredTasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground h-32">
                    No tasks found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTasks.map((task) => (
                  <TableRow
                    key={task.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => {
                      setSelectedTask(task)
                      setDialogOpen(true)
                    }}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(task.status)}
                        <span className="text-sm capitalize">{task.status.replace("_", " ").toLowerCase()}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{task.title}</div>
                        {task.description && (
                          <div className="text-sm text-muted-foreground line-clamp-1">{task.description}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getPriorityColor(task.priority) as any}>{task.priority}</Badge>
                    </TableCell>
                    <TableCell>{task.assigned_to_name || "Unassigned"}</TableCell>
                    <TableCell>{task.due_date ? formatDate(task.due_date) : "No due date"}</TableCell>
                    <TableCell>
                      {task.task_type ? (
                        <Badge variant="outline">{task.task_type}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={selectedTask}
        onSuccess={() => {
          loadTasks()
          setDialogOpen(false)
        }}
      />
    </div>
  )
}
