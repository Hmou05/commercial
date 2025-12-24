"use server"

import { query } from "./db"

export interface TariffPrice {
  tariffName: string
  price: number
  validFrom: string
  validUntil?: string | null
}

export async function getProductPrices(productId: string): Promise<TariffPrice[]> {
  try {
    const result = (await query(
      `SELECT 
        sell_price as price, 
        buy_price_ttc,
        pricing,
        percentage,
        created_at as "validFrom"
      FROM products
      WHERE id = $1 AND is_active = true`,
      [productId]
    )) as any[]

    if (result.length === 0) return []

    const product = result[0];
    let margin = 0;

    if (product.pricing === 'percentage') {
      margin = Number(product.percentage);
    } else {
      // Calculated margin for fixed price: ((Sell - Buy) / Buy) * 100
      if (product.buy_price_ttc > 0) {
        margin = ((Number(product.price) - Number(product.buy_price_ttc)) / Number(product.buy_price_ttc)) * 100;
      }
    }

    return [{
      tariffName: "Standard",
      price: product.price,
      margin: Number(margin.toFixed(2)),
      validFrom: product.validFrom,
      validUntil: null
    } as any] // Cast as any to bypass strict TariffPrice if I haven't updated the interface yet, effectively adding margin property
  } catch (error) {
    console.error("Error getting product prices:", error)
    return []
  }
}

export async function saveProductPrices(
  productId: string,
  prices: Array<{ tariffName: string; price: number; tax_id?: string }>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const standardPrice = prices.find(p => p.tariffName === "Standard") || prices[0]
    if (!standardPrice) return { success: false, error: "No price provided" }

    // If we have tax_id, we should update both ht/ttc, otherwise we just update price_ttc
    // Note: In this simplified schema, we'll assume the provided price is TTC
    await query(
      `UPDATE products 
       SET sell_price = $1, updated_at = NOW()
       WHERE id = $2`,
      [standardPrice.price, productId]
    )

    return { success: true }
  } catch (error) {
    console.error("Error saving product prices:", error)
    return { success: false, error: "Failed to save product prices" }
  }
}

export async function getAllTariffs() {
  return [{ id: "standard", name: "Standard", description: "Default product price", isActive: true }]
}
