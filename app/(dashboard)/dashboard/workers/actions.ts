"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createWorker(data: any) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `INSERT INTO workers (first_name, last_name, email, phone, role, salary, hire_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [data.first_name, data.last_name, data.email, data.phone, data.role, data.salary || 0, data.hire_date || null, data.status || 'active']
    )
    revalidatePath("/dashboard/workers")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateWorker(id: number, data: any) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `UPDATE workers SET first_name=$1, last_name=$2, email=$3, phone=$4, role=$5, salary=$6, hire_date=$7, status=$8
       WHERE id = $9`,
      [data.first_name, data.last_name, data.email, data.phone, data.role, data.salary || 0, data.hire_date || null, data.status, id]
    )
    revalidatePath("/dashboard/workers")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteWorker(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(`DELETE FROM workers WHERE id = $1`, [id])
    revalidatePath("/dashboard/workers")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: "Worker cannot be deleted (they may be assigned to tasks)." }
  }
}
