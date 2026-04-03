"use server"

import { query } from "@/lib/db"

export async function getProductPriceHistory(productId: number) {
    try {
        const history = await query<any>(`
      SELECT 
        pdn.date,
        pdni.price as buy_price,
        s.name as supplier_name,
        pdn.supplier_delivery_note_number as doc_number
      FROM purchase_delivery_note_items pdni
      JOIN purchase_delivery_notes pdn ON pdni.delivery_note_id = pdn.id
      JOIN suppliers s ON pdn.supplier_id = s.id
      WHERE pdni.product_id = $1
      ORDER BY pdn.date ASC
    `, [productId])

        return history.map((h: any) => ({
            date: h.date,
            price: Number(h.buy_price),
            supplier: h.supplier_name,
            document: h.doc_number
        }))
    } catch (error) {
        console.error("Price history error:", error)
        return []
    }
}
