"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import type { Box } from "@/lib/types"

export async function getBoxes() {
    try {
        const boxes = await query<Box>(`
      SELECT 
        b.*,
        p1.name as simple_product_name,
        p2.name as box_product_name,
        vp2.total_stock as total_stock,
        vp2.sell_price as box_price
      FROM boxes b
      JOIN products p1 ON b.simple_product_id = p1.id
      JOIN products p2 ON b.box_product_id = p2.id
      JOIN v_products vp2 ON b.box_product_id = vp2.id
      ORDER BY p1.name ASC
    `)
        return boxes
    } catch (error) {
        console.error("Get boxes error:", error)
        return []
    }
}

export async function createBox(data: { simple_product_id: number; quantity: number }) {
    const session = await getSession()
    if (!session) {
        return { success: false, error: "Unauthorized" }
    }

    try {
        await query(
            `INSERT INTO boxes (simple_product_id, quantity, created_by) VALUES ($1, $2, $3)`,
            [data.simple_product_id, data.quantity, session.id]
        )
        return { success: true }
    } catch (error) {
        console.error("Create box error:", error)
        return { success: false, error: "Failed to create box" }
    }
}

export async function updateBox(id: number, data: { quantity: number }) {
    const session = await getSession()
    if (!session) {
        return { success: false, error: "Unauthorized" }
    }

    try {
        await query(
            `UPDATE boxes SET quantity = $1, updated_by = $2, updated_at = NOW() WHERE id = $3`,
            [data.quantity, session.id, id]
        )
        return { success: true }
    } catch (error) {
        console.error("Update box error:", error)
        return { success: false, error: "Failed to update box" }
    }
}

export async function deleteBox(id: number) {
    const session = await getSession()
    if (!session) {
        return { success: false, error: "Unauthorized" }
    }

    try {
        await query(`DELETE FROM boxes WHERE id = $1`, [id])
        return { success: true }
    } catch (error) {
        console.error("Delete box error:", error)
        return { success: false, error: "Failed to delete box" }
    }
}
