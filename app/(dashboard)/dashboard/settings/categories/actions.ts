"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

async function requireSession() {
  return await getSession()
}

export async function createCategory(formData: FormData) {
  const session = await requireSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const name = formData.get("name") as string

    if (!name) {
      return { success: false, error: "Name is required" }
    }

    await query(
      `
      INSERT INTO categories (name, created_by)
      VALUES ($1, $2)
      `,
      [name, session.id],
    )

    revalidatePath("/dashboard/settings/categories")
    return { success: true }
  } catch (error: any) {
    console.error("Error creating category:", error)
    return { success: false, error: error.message || "Failed to create category" }
  }
}

export async function updateCategory(id: number, formData: FormData) {
  const session = await requireSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const name = formData.get("name") as string
    if (!name) {
      return { success: false, error: "Name is required" }
    }

    await query(
      `
      UPDATE categories
      SET name = $1, updated_by = $2, updated_at = NOW()
      WHERE id = $3
      `,
      [name, session.id, id],
    )

    revalidatePath("/dashboard/settings/categories")
    return { success: true }
  } catch (error: any) {
    console.error("Error updating category:", error)
    return { success: false, error: error.message || "Failed to update category" }
  }
}

export async function deleteCategory(id: number) {
  const session = await requireSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `
      DELETE FROM categories
      WHERE id = $1
      `,
      [id],
    )

    revalidatePath("/dashboard/settings/categories")
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting category:", error)
    return { success: false, error: error.message || "Failed to delete category" }
  }
}
