"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createTask, updateTask, deleteTask } from "./actions"
import { toast } from "sonner"
import { Trash2 } from "lucide-react"

const taskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.string().default("todo"),
  priority: z.string().default("medium"),
  worker_id: z.coerce.number().optional().or(z.literal(0)),
  due_date: z.string().optional().or(z.literal("")),
})

export function TaskForm({ open, onOpenChange, initialData, workers, defaultStatus, onSaved }: any) {
  const [loading, setLoading] = useState(false)

  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      status: initialData?.status || defaultStatus,
      priority: initialData?.priority || "medium",
      worker_id: initialData?.worker_id || 0,
      due_date: initialData?.due_date ? new Date(initialData.due_date).toISOString().split('T')[0] : "",
    },
  })

  // Reset form when initialData changes
  useState(() => {
    if (open) {
      form.reset({
        title: initialData?.title || "",
        description: initialData?.description || "",
        status: initialData?.status || defaultStatus,
        priority: initialData?.priority || "medium",
        worker_id: initialData?.worker_id || 0,
        due_date: initialData?.due_date ? new Date(initialData.due_date).toISOString().split('T')[0] : "",
      })
    }
  })

  const onSubmit = async (data: z.infer<typeof taskSchema>) => {
    setLoading(true)
    try {
      const parsedData = { 
        ...data, 
        worker_id: data.worker_id === 0 ? null : data.worker_id,
        due_date: data.due_date === "" ? null : data.due_date 
      }
      
      const result = initialData?.id 
        ? await updateTask(initialData.id, parsedData)
        : await createTask(parsedData)

      if (result.success) {
        toast.success(initialData ? "Task updated" : "Task created")
        onSaved()
      } else {
        toast.error(result.error || "Something went wrong")
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!initialData?.id) return
    if (!confirm("Are you sure you want to delete this task?")) return
    
    setLoading(true)
    const res = await deleteTask(initialData.id)
    if (res.success) {
      toast.success("Task deleted")
      onSaved()
    } else {
      toast.error(res.error)
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <div className="flex justify-between items-center pr-6">
            <DialogTitle>{initialData ? "Edit Task" : "Add Task"}</DialogTitle>
            {initialData && (
              <Button variant="ghost" size="icon" onClick={handleDelete} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem>
                <FormLabel>Task Title <span className="text-red-500">*</span></FormLabel>
                <FormControl><Input placeholder="E.g., Install new PVC pipes at Zone A" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl><Textarea placeholder="Details..." {...field} className="min-h-[100px]" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="review">Review</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              
              <FormField control={form.control} name="priority" render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="worker_id" render={({ field }) => (
                <FormItem>
                  <FormLabel>Assignee</FormLabel>
                  <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={String(field.value)}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Unassigned"/></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="0">Unassigned</SelectItem>
                      {workers.map((w: any) => (
                        <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              
              <FormField control={form.control} name="due_date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Due Date</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Task"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
