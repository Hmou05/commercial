"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createWarehouse(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const location = formData.get("location") as string

  try {
    await query(
      `
      INSERT INTO warehouses (name, location, created_by)
      VALUES ($1, $2, $3)
    `,
      [name, location, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Create warehouse error:", error)
    return { success: false, error: "Failed to create warehouse" }
  }
}

export async function updateWarehouse(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const location = formData.get("location") as string

  try {
    await query(
      `
      UPDATE warehouses 
      SET name = $1, location = $2, updated_by = $3, updated_at = NOW()
      WHERE id = $4
    `,
      [name, location, session.id, id],
    )

    return { success: true }
  } catch (error) {
    console.error("Update warehouse error:", error)
    return { success: false, error: "Failed to update warehouse" }
  }
}

export async function deleteWarehouse(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `
      DELETE FROM warehouses 
      WHERE id = $1
    `,
      [id],
    )

    return { success: true }
  } catch (error) {
    console.error("Delete warehouse error:", error)
    return { success: false, error: "Failed to delete warehouse" }
  }
}
