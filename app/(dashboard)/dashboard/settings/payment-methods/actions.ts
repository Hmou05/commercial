"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function togglePaymentMethod(id: string, isActive: boolean) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(`UPDATE payment_methods SET is_active = $1 WHERE id = $2`, [isActive, id])
    revalidatePath("/dashboard/settings/payment-methods")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function addPaymentMethod(name: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    if (!name.trim()) return { success: false, error: "Name required" }
    await query(`INSERT INTO payment_methods (name, is_active) VALUES ($1, true)`, [name])
    revalidatePath("/dashboard/settings/payment-methods")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: "Method name must be unique" }
  }
}

export async function deletePaymentMethod(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(`DELETE FROM payment_methods WHERE id = $1`, [id])
    revalidatePath("/dashboard/settings/payment-methods")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: "Cannot delete this method as it's already in use. You should disable it instead." }
  }
}
