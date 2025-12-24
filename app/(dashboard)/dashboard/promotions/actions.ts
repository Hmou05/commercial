"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function createPromotion(data: {
  name: string
  description: string
  discount_type: "percentage" | "fixed"
  discount_value: number
  min_amount?: number
  min_quantity?: number
  valid_from: Date
  valid_until: Date
  products: string[]
}) {
  const session = await getSession()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const promotionId = crypto.randomUUID()
  await query(
    `
    INSERT INTO Promotion (id, name, description, discount_type, discount_value, min_amount, min_quantity, valid_from, valid_until, is_active, created_by, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, NOW())
  `,
    [
      promotionId,
      data.name,
      data.description,
      data.discount_type,
      data.discount_value,
      data.min_amount,
      data.min_quantity,
      data.valid_from,
      data.valid_until,
      session.user.id,
    ],
  )

  for (const productId of data.products) {
    await query(`INSERT INTO PromotionProduct (id, promotion_id, product_id) VALUES ($1, $2, $3)`, [
      crypto.randomUUID(),
      promotionId,
      productId,
    ])
  }

  revalidatePath("/dashboard/promotions")
  return { success: true, id: promotionId }
}

export async function updatePromotion(id: string, data: Partial<any>) {
  const session = await getSession()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await query(
    `
    UPDATE Promotion 
    SET name = $1, description = $2, discount_type = $3, discount_value = $4, min_amount = $5, min_quantity = $6, valid_from = $7, valid_until = $8
    WHERE id = $9
  `,
    [
      data.name,
      data.description,
      data.discount_type,
      data.discount_value,
      data.min_amount,
      data.min_quantity,
      data.valid_from,
      data.valid_until,
      id,
    ],
  )

  revalidatePath("/dashboard/promotions")
  return { success: true }
}

export async function deletePromotion(id: string) {
  const session = await getSession()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await query(`DELETE FROM Promotion WHERE id = $1`, [id])
  revalidatePath("/dashboard/promotions")
  return { success: true }
}
