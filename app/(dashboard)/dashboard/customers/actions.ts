"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createCustomer(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const type = (formData.get("type") as string) || "enterprise"
  const phone = (formData.get("phone") as string) || null
  const email = (formData.get("email") as string) || null
  const ice = (formData.get("ice") as string) || null
  const address = (formData.get("address") as string) || null


  try {
    await query(
      `
      INSERT INTO customers (name, type, phone, email, ice, address, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `,
      [name, type, phone, email, ice, address, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Create customer error:", error)
    return { success: false, error: "Failed to create customer" }
  }
}

export async function updateCustomer(id: string, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const type = (formData.get("type") as string) || "enterprise"
  const phone = (formData.get("phone") as string) || null
  const email = (formData.get("email") as string) || null
  const ice = (formData.get("ice") as string) || null
  const address = (formData.get("address") as string) || null


  try {
    await query(
      `
      UPDATE customers 
      SET name = $1, type = $2, phone = $3, email = $4, ice = $5, address = $6, updated_by = $7, updated_at = NOW()
      WHERE id = $8
    `,
      [name, type, phone, email, ice, address, session.id, id],
    )

    return { success: true }
  } catch (error) {
    console.error("Update customer error:", error)
    return { success: false, error: "Failed to update customer" }
  }
}

export async function deleteCustomer(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    await query(
      `
      DELETE FROM customers 
      WHERE id = $1
    `,
      [id],
    )

    return { success: true, id, tableName: "customers" }
  } catch (error) {
    console.error("Delete customer error:", error)
    return { success: false, error: "Failed to delete customer" }
  }
}
