"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createWorker(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const firstName = formData.get("first_name") as string
    const lastName = formData.get("last_name") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const role = formData.get("role") as string
    const salary = formData.get("salary") as string

    await query(
      `INSERT INTO workers (
        first_name, last_name, email, phone, role, salary, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7
      )`,
      [
        firstName,
        lastName,
        email || null,
        phone || null,
        role || null,
        salary ? Number.parseFloat(salary) : 0,
        session.id,
      ],
    )

    revalidatePath("/dashboard/workers")
    return { success: true }
  } catch (error: any) {
    console.error("Error creating worker:", error)
    return { success: false, error: error.message || "Failed to create worker" }
  }
}

export async function updateWorker(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const firstName = formData.get("first_name") as string
    const lastName = formData.get("last_name") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const role = formData.get("role") as string
    const salary = formData.get("salary") as string

    await query(
      `UPDATE workers SET
        first_name = $1, last_name = $2, email = $3, phone = $4,
        role = $5, salary = $6, updated_at = NOW(), updated_by = $7
      WHERE id = $8`,
      [
        firstName,
        lastName,
        email || null,
        phone || null,
        role || null,
        salary ? Number.parseFloat(salary) : 0,
        session.id,
        id,
      ],
    )

    revalidatePath("/dashboard/workers")
    return { success: true }
  } catch (error: any) {
    console.error("Error updating worker:", error)
    return { success: false, error: error.message || "Failed to update worker" }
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
    return { success: true, id, tableName: "workers" }
  } catch (error: any) {
    console.error("Error deleting worker:", error)
    return { success: false, error: error.message || "Failed to delete worker" }
  }
}
