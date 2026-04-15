"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function moveTask(taskId: number, newStatus: string, newPositionIndex: number) {
  try {
    await query(`UPDATE tasks SET status = $1, position_index = $2 WHERE id = $3`, [newStatus, newPositionIndex, taskId])
    revalidatePath("/dashboard/tasks")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function createTask(data: any) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    await query(`
      INSERT INTO tasks (title, description, status, priority, worker_id, due_date, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [data.title, data.description, data.status || "todo", data.priority || "medium", data.worker_id || null, data.due_date || null, session.id])
    
    revalidatePath("/dashboard/tasks")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateTask(id: number, data: any) {
  try {
    await query(`
      UPDATE tasks SET title=$1, description=$2, status=$3, priority=$4, worker_id=$5, due_date=$6, updated_at=NOW()
      WHERE id = $7
    `, [data.title, data.description, data.status, data.priority, data.worker_id || null, data.due_date || null, id])
    
    revalidatePath("/dashboard/tasks")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteTask(id: number) {
  try {
    await query(`DELETE FROM tasks WHERE id = $1`, [id])
    revalidatePath("/dashboard/tasks")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: "Task cannot be deleted" }
  }
}
