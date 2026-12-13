import { query } from "./db"

/**
 * Get available stock for a product in a specific warehouse,
 * accounting for reservations (draft quotes, etc.)
 */
export async function getAvailableStock(productId: number, warehouseId: number): Promise<number> {
    try {
        // 1. Get physical stock
        const physicalResult = await query<{ qty: number }>(
            "SELECT qty FROM stock WHERE product_id = $1 AND warehouse_id = $2",
            [productId, warehouseId]
        )
        const physicalQty = Number(physicalResult[0]?.qty || 0)

        // 2. Get reservations (items in draft quotes for this product)
        // Note: We're assuming draft quotes act as reservations
        const reservationResult = await query<{ reserved: number }>(
            `
      SELECT COALESCE(SUM(qi.qty), 0) as reserved
      FROM quote_items qi
      JOIN quotes q ON qi.quote_id = q.id
      WHERE qi.product_id = $1 AND q.status = 'draft'
      `,
            [productId]
        )
        const reservedQty = Number(reservationResult[0]?.reserved || 0)

        return Math.max(0, physicalQty - reservedQty)
    } catch (error) {
        console.error("Error calculating available stock:", error)
        return 0
    }
}

/**
 * Check if a specific quantity is available for reservation
 */
export async function isStockAvailable(productId: number, warehouseId: number, requestedQty: number): Promise<boolean> {
    const available = await getAvailableStock(productId, warehouseId)
    return available >= requestedQty
}
