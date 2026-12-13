"use server"

import { query } from "./db"

export interface TariffPrice {
  tariffName: string
  price: number
  validFrom: string
  validUntil?: string | null
}

export async function getProductPrices(productId: number): Promise<TariffPrice[]> {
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

    // Margin is now handled by DB trigger 'trg_pricing_consistency' and stored in 'percentage' column
    const margin = Number(product.percentage);

    return [{
      tariffName: "Standard",
      price: product.price,
      margin: margin,
      validFrom: product.validFrom,
      validUntil: null
    } as any]
  } catch (error) {
    console.error("Error getting product prices:", error)
    return []
  }
}

export async function saveProductPrices(
  productId: number,
  prices: Array<{ tariffName: string; price: number; tax_id?: string }>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const standardPrice = prices.find(p => p.tariffName === "Standard") || prices[0]
    if (!standardPrice) return { success: false, error: "No price provided" }

    // Note: The database trigger 'trg_pricing_consistency' will automatically recalculate:
    // - percentage (if fixed pricing)
    // - sell_price (if percentage pricing) -> though here we are setting sell_price explicitly so it acts as fixed for this update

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
