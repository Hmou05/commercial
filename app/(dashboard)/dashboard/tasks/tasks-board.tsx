"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Plus, GripVertical, AlertTriangle } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { moveTask } from "./actions"
import { TaskForm } from "./task-form"
import { toast } from "sonner"

const COLUMNS = [
  { id: "todo", title: "To Do", bg: "bg-slate-100 dark:bg-slate-900" },
  { id: "in_progress", title: "In Progress", bg: "bg-blue-50 dark:bg-blue-900/20" },
  { id: "review", title: "Review", bg: "bg-amber-50 dark:bg-amber-900/20" },
  { id: "done", title: "Done", bg: "bg-green-50 dark:bg-green-900/20" },
]

export function TasksBoard({ initialTasks, workers }: { initialTasks: any[], workers: any[] }) {
  const [tasks, setTasks] = useState(initialTasks)
  const [draggedTask, setDraggedTask] = useState<any | null>(null)
  
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<any | null>(null)
  const [defaultStatus, setDefaultStatus] = useState("todo")

  const handleDragStart = (e: React.DragEvent, task: any) => {
    setDraggedTask(task)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault() // Necessary to allow dropping
  }

  const handleDrop = async (e: React.DragEvent, statusId: string) => {
    e.preventDefault()
    if (!draggedTask) return

    if (draggedTask.status !== statusId) {
      // Optimistic update
      const newTasks = tasks.map(t => t.id === draggedTask.id ? { ...t, status: statusId } : t)
      setTasks(newTasks)
      
      const result = await moveTask(draggedTask.id, statusId, 0)
      if (!result.success) {
        toast.error("Failed to move task")
        setTasks(tasks) // revert
      }
    }
    setDraggedTask(null)
  }

  const openForm = (task: any = null, status = "todo") => {
    setSelectedTask(task)
    setDefaultStatus(status)
    setIsFormOpen(true)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'destructive'
      case 'high': return 'default'
      default: return 'secondary'
    }
  }

  return (
    <div className="flex-1 flex gap-4 overflow-x-auto pb-4">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter(t => t.status === col.id)
        
        return (
          <div 
            key={col.id} 
            className={`min-w-[320px] w-[320px] rounded-xl flex flex-col ${col.bg} border`}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className="p-3 border-b flex justify-between items-center bg-white/50 dark:bg-black/20 rounded-t-xl">
              <div className="font-semibold">{col.title} <span className="text-muted-foreground ml-1 text-sm">({colTasks.length})</span></div>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openForm(null, col.id)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-3 flex-1 overflow-y-auto space-y-3">
              {colTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task)}
                  onClick={() => openForm(task)}
                  className="bg-background border rounded-lg p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors"
                >
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <h4 className="font-medium text-sm leading-tight">{task.title}</h4>
                    {task.priority !== 'low' && task.priority !== 'medium' && (
                      <Badge variant={getPriorityColor(task.priority) as any} className="text-[10px] h-4 px-1">
                        {task.priority}
                      </Badge>
                    )}
                  </div>
                  
                  {task.worker_name && (
                    <div className="text-xs text-muted-foreground mb-2 flex items-center">
                      <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center mr-1.5 text-[10px] font-bold">
                        {task.worker_name.charAt(0)}
                      </div>
                      {task.worker_name}
                    </div>
                  )}

                  {task.due_date && (
                    <div className="text-[10px] text-muted-foreground flex items-center mt-2">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Due: {new Date(task.due_date).toLocaleDateString()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}
      
      <TaskForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
        initialData={selectedTask}
        workers={workers}
        defaultStatus={defaultStatus}
        onSaved={() => {
          setIsFormOpen(false)
          window.location.reload()
        }}
      />
    </div>
  )
}
