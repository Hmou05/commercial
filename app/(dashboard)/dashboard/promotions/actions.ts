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
  products: number[]
}) {
  const session = await getSession()
  if (!session?.id) throw new Error("Unauthorized")

  const result = await query<{ id: number }>(
    `
    INSERT INTO Promotion (name, description, discount_type, discount_value, min_amount, min_quantity, valid_from, valid_until, is_active, created_by, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9, NOW())
    RETURNING id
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
      session.id,
    ],
  )
  const promotionId = result[0].id

  for (const productId of data.products) {
    await query(`INSERT INTO PromotionProduct (promotion_id, product_id) VALUES ($1, $2)`, [
      promotionId,
      productId,
    ])
  }

  revalidatePath("/dashboard/promotions")
  return { success: true, id: promotionId }
}

export async function updatePromotion(id: number, data: Partial<any>) {
  const session = await getSession()
  if (!session?.id) throw new Error("Unauthorized")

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

  if (data.products) {
    // Delete existing products
    await query(`DELETE FROM PromotionProduct WHERE promotion_id = $1`, [id])

    // Insert new products
    for (const productId of data.products) {
      await query(`INSERT INTO PromotionProduct (promotion_id, product_id) VALUES ($1, $2)`, [
        id,
        productId,
      ])
    }
  }

  revalidatePath("/dashboard/promotions")
  return { success: true }
}

export async function deletePromotion(id: number) {
  const session = await getSession()
  if (!session?.id) throw new Error("Unauthorized")

  await query(`DELETE FROM Promotion WHERE id = $1`, [id])
  revalidatePath("/dashboard/promotions")
  return { success: true }
}
