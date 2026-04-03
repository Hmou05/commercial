"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"

export async function createCategory(formData: FormData) {
  try {
    const name = formData.get("name") as string

    if (!name) {
      return { success: false, error: "Name is required" }
    }

    await query(
      `
      INSERT INTO categories (name)
      VALUES ($1)
      `,
      [name],
    )

    revalidatePath("/dashboard/settings/categories")
    return { success: true }
  } catch (error: any) {
    console.error("Error creating category:", error)
    return { success: false, error: error.message || "Failed to create category" }
  }
}

export async function updateCategory(id: number, formData: FormData) {
  try {
    const name = formData.get("name") as string
    if (!name) {
      return { success: false, error: "Name is required" }
    }

    await query(
      `
      UPDATE categories
      SET name = $1, updated_at = NOW()
      WHERE id = $2
      `,
      [name, id],
    )

    revalidatePath("/dashboard/settings/categories")
    return { success: true }
  } catch (error: any) {
    console.error("Error updating category:", error)
    return { success: false, error: error.message || "Failed to update category" }
  }
}

export async function deleteCategory(id: number) {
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
