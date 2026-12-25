"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function createTax(data: { name: string; rate: number }) {
  const session = await getSession()
  if (!session) throw new Error("Unauthorized")

  const result = await query<{ id: string }>(
    `INSERT INTO tax (name, rate) VALUES ($1, $2) RETURNING id`,
    [data.name, data.rate],
  )

  revalidatePath("/dashboard/settings/tax")
  return { success: true, id: result[0].id }
}

export async function updateTax(id: string, data: { name: string; rate: number }) {
  const session = await getSession()
  if (!session) throw new Error("Unauthorized")

  await query(`UPDATE tax SET name = $1, rate = $2, updated_at = NOW() WHERE id = $3`, [data.name, data.rate, id])

  revalidatePath("/dashboard/settings/tax")
  return { success: true }
}

export async function deleteTax(id: string) {
  const session = await getSession()
  if (!session) throw new Error("Unauthorized")

  await query(`DELETE FROM tax WHERE id = $1`, [id])

  revalidatePath("/dashboard/settings/tax")
  return { success: true }
}
