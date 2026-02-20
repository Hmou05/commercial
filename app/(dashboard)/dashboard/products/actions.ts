"use server"

import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import type { Product, ProductComponent } from "@/lib/types"

// =============================================
// SIMPLE PRODUCT ACTIONS
// =============================================

export async function createProduct(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const tax_id = Number(formData.get("tax_id"))
  const category_id = formData.get("category_id") as string
  const buy_price_ht = Number.parseFloat(formData.get("buy_price_ht") as string)
  const buy_price_ttc = Number.parseFloat(formData.get("buy_price_ttc") as string)
  const pricing = formData.get("pricing") as string
  const sell_price = Number.parseFloat(formData.get("sell_price") as string)
  const stock_alert = Number.parseInt(formData.get("stock_alert") as string) || 0

  const percentage = Number.parseFloat(formData.get("percentage") as string) || -1

  // Calculate sell_price if pricing is percentage
  let finalSellPrice = sell_price
  if (pricing === "percentage" && percentage !== -1) {
    finalSellPrice = buy_price_ttc * (1 + percentage / 100)
    // Round to 2 decimal places
    finalSellPrice = Math.round(finalSellPrice * 100) / 100
  }

  // Handle Image Upload
  const imageFile = formData.get("image") as File
  let imageBuffer: Buffer | null = null
  if (imageFile && imageFile.size > 0) {
    const arrayBuffer = await imageFile.arrayBuffer()
    imageBuffer = Buffer.from(arrayBuffer)
  }

  try {
    const categoryIdNum = category_id && category_id !== "none" ? Number(category_id) : null

    await query(
      `
      INSERT INTO products (name, product_type, category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, percentage, sell_price, stock_alert, image_data, created_by)
      VALUES ($1, 'simple', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `,
      [name, categoryIdNum, tax_id || null, buy_price_ht, buy_price_ttc, pricing, percentage, finalSellPrice, stock_alert, imageBuffer as any, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Create product error:", error)
    return { success: false, error: "Failed to create product" }
  }
}

export async function updateProduct(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const tax_id = Number(formData.get("tax_id"))
  const category_id = formData.get("category_id") as string
  const buy_price_ht = Number.parseFloat(formData.get("buy_price_ht") as string)
  const buy_price_ttc = Number.parseFloat(formData.get("buy_price_ttc") as string)
  const pricing = formData.get("pricing") as string
  const sell_price = Number.parseFloat(formData.get("sell_price") as string)
  const stock_alert = Number.parseInt(formData.get("stock_alert") as string) || 0

  const percentage = Number.parseFloat(formData.get("percentage") as string) || -1

  // Calculate sell_price if pricing is percentage
  let finalSellPrice = sell_price
  if (pricing === "percentage" && percentage !== -1) {
    finalSellPrice = buy_price_ttc * (1 + percentage / 100)
    // Round to 2 decimal places
    finalSellPrice = Math.round(finalSellPrice * 100) / 100
  }

  // Handle Image Upload
  const imageFile = formData.get("image") as File
  let imageBuffer: Buffer | null = null
  if (imageFile && imageFile.size > 0) {
    const arrayBuffer = await imageFile.arrayBuffer()
    imageBuffer = Buffer.from(arrayBuffer)
  }
  try {
    const categoryIdNum = category_id && category_id !== "none" ? Number(category_id) : null

    // Dynamic query building to handle optional image update
    let sql = `
      UPDATE products 
      SET name = $1, category_id = $2, tax_id = $3, buy_price_ht = $4, buy_price_ttc = $5, pricing = $6, percentage = $7, sell_price = $8, stock_alert = $9,
          updated_by = $10, updated_at = NOW()
    `
    const params: any[] = [name, categoryIdNum, tax_id || null, buy_price_ht, buy_price_ttc, pricing, percentage, finalSellPrice, stock_alert, session.id]

    if (imageBuffer) {
      sql += `, image_data = $${params.length + 1}`
      params.push(imageBuffer)
    }

    sql += ` WHERE id = $${params.length + 1}`
    params.push(id)

    await query(sql, params)

    return { success: true }
  } catch (error) {
    console.error("Update product error:", error)
    return { success: false, error: "Failed to update product" }
  }
}

export async function deleteProduct(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    // 1. Find linked products (if this is a simple product, it might be part of a Box)
    // The trigger fn_sync_box_product deletes OLD.box_product_id when a box is deleted.
    // So we must check if those box products are used elsewhere first.
    const linkedBoxProducts = await query<{ box_product_id: number; name: string }>(
      `SELECT b.box_product_id, p.name 
       FROM boxes b 
       JOIN products p ON b.box_product_id = p.id 
       WHERE b.simple_product_id = $1`,
      [id]
    )

    // Check all item tables for the product itself and its linked box products
    const tableChecks = [
      { table: "sales_invoice_items", name: "une Facture Client" },
      { table: "sales_delivery_note_items", name: "un Bon de Livraison Client" },
      { table: "purchase_invoice_items", name: "une Facture Fournisseur" },
      { table: "purchase_delivery_note_items", name: "un Bon de Réception Fournisseur" },
      { table: "quote_items", name: "un Devis" },
      { table: "purchase_order_items", name: "un Bon de Commande" },
      { table: "sales_return_items", name: "un Retour Client" },
      { table: "purchase_return_items", name: "un Retour Fournisseur" },
    ]

    for (const check of tableChecks) {
      // Check the product itself
      const selfResult = await query(
        `SELECT id FROM ${check.table} WHERE product_id = $1 LIMIT 1`,
        [id]
      )
      if (selfResult.length > 0) {
        return {
          success: false,
          error: `Cet article ne peut pas être supprimé car il est utilisé dans ${check.name}.`
        }
      }

      // Check linked box products
      for (const box of linkedBoxProducts) {
        const boxResult = await query(
          `SELECT id FROM ${check.table} WHERE product_id = $1 LIMIT 1`,
          [box.box_product_id]
        )
        if (boxResult.length > 0) {
          return {
            success: false,
            error: `Cet article ne peut pas être supprimé car l'article boîte associé "${box.name}" est utilisé dans ${check.name}.`
          }
        }
      }
    }

    // Also check if it's a component of a Kit (composed product) - this is different from Boxes
    const kitResult = await query<{ kit_name: string }>(
      `SELECT p.name as kit_name 
       FROM product_components pc 
       JOIN products p ON pc.kit_product_id = p.id 
       WHERE pc.component_product_id = $1 LIMIT 1`,
      [id]
    )
    if (kitResult.length > 0) {
      return {
        success: false,
        error: `Cet article ne peut pas être supprimé car il fait partie du kit "${kitResult[0].kit_name}".`
      }
    }

    // Now safe to delete
    await query(`DELETE FROM products WHERE id = $1`, [id])

    return { success: true, id, tableName: "products" }
  } catch (error: any) {
    console.error("Delete product error:", error)
    return {
      success: false,
      error: error.message?.includes("foreign key")
        ? "Cet article ne peut pas être supprimé car il est référencé par d'autres documents."
        : "Échec de la suppression de l'article."
    }
  }
}

// =============================================
// SERVICE PRODUCT ACTIONS  
// =============================================

export async function createService(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const category_id = formData.get("category_id") as string
  const sell_price = Number.parseFloat(formData.get("sell_price") as string) || 0

  try {
    // Force 20% tax rate
    const taxResult = await query<{ id: number }>("SELECT id FROM tax WHERE rate = 20 LIMIT 1")
    const tax_id = taxResult[0]?.id || null

    const categoryIdNum = category_id && category_id !== "none" ? Number(category_id) : null

    await query(
      `
      INSERT INTO products (name, product_type, category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, percentage, sell_price, stock_alert, created_by)
      VALUES ($1, 'service', $2, $3, 0, 0, 'fixed', -1, $4, -1, $5)
    `,
      [name, categoryIdNum, tax_id, sell_price, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Create service error:", error)
    return { success: false, error: "Failed to create service" }
  }
}

export async function updateService(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const category_id = formData.get("category_id") as string
  const sell_price = Number.parseFloat(formData.get("sell_price") as string) || 0

  try {
    // Force 20% tax rate
    const taxResult = await query<{ id: number }>("SELECT id FROM tax WHERE rate = 20 LIMIT 1")
    const tax_id = taxResult[0]?.id || null

    const categoryIdNum = category_id && category_id !== "none" ? Number(category_id) : null

    await query(
      `
      UPDATE products 
      SET name = $1, category_id = $2, tax_id = $3, sell_price = $4, updated_by = $5, updated_at = NOW()
      WHERE id = $6
    `,
      [name, categoryIdNum, tax_id, sell_price, session.id, id],
    )

    return { success: true }
  } catch (error) {
    console.error("Update service error:", error)
    return { success: false, error: "Failed to update service" }
  }
}

// =============================================
// COMPOSED PRODUCT (KIT) ACTIONS
// =============================================

interface KitComponentInput {
  product_id: number
  quantity: number
}

interface CreateKitData {
  name: string
  tax_id: number
  installation_cost: number
  components: KitComponentInput[]
}

export async function createKit(data: CreateKitData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { name, tax_id, components } = data

  if (!components || components.length === 0) {
    return { success: false, error: "A kit must have at least one component" }
  }

  try {
    // Calculate totals
    const componentIds = components.map(c => c.product_id)
    const componentProducts = await query<{ id: number; buy_price_ht: number, buy_price_ttc: number, sell_price: number }>(
      `SELECT id, buy_price_ht, buy_price_ttc, sell_price FROM products WHERE id = ANY($1)`,
      [componentIds]
    )

    let totalBuyHt = 0
    let totalBuyTtc = 0
    let totalSellPrice = 0

    for (const comp of components) {
      const product = componentProducts.find(p => p.id === comp.product_id)
      if (product) {
        totalBuyHt += Number(product.buy_price_ht) * comp.quantity
        totalBuyTtc += Number(product.buy_price_ttc) * comp.quantity
        totalSellPrice += (Number(product.sell_price) * comp.quantity)
      }
    }

    // Add kit level installation cost to sell price
    totalSellPrice += data.installation_cost

    // Insert the kit product
    const result = await query<{ id: number }>(
      `
      INSERT INTO products (name, product_type, category_id, tax_id, buy_price_ht, buy_price_ttc, pricing, percentage, sell_price, stock_alert, installation_cost, created_by)
      VALUES ($1, 'composed', NULL, $2, $3, $4, 'fixed', -1, $5, 0, $6, $7)
      RETURNING id
    `,
      [name, tax_id, totalBuyHt, totalBuyTtc, totalSellPrice, data.installation_cost, session.id]
    )

    const kitId = result[0].id

    // Insert components
    for (const comp of components) {
      await query(
        `INSERT INTO product_components (kit_product_id, component_product_id, quantity) VALUES ($1, $2, $3)`,
        [kitId, comp.product_id, comp.quantity]
      )
    }

    return { success: true, kitId }
  } catch (error) {
    console.error("Create kit error:", error)
    return { success: false, error: "Failed to create kit" }
  }
}

export async function updateKit(id: number, data: CreateKitData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const { name, tax_id, components } = data

  if (!components || components.length === 0) {
    return { success: false, error: "A kit must have at least one component" }
  }

  try {
    // Calculate totals
    const componentIds = components.map(c => c.product_id)
    const componentProducts = await query<{ id: number; buy_price_ht: number, buy_price_ttc: number, sell_price: number }>(
      `SELECT id, buy_price_ht, buy_price_ttc, sell_price FROM products WHERE id = ANY($1)`,
      [componentIds]
    )

    let totalBuyHt = 0
    let totalBuyTtc = 0
    let totalSellPrice = 0

    for (const comp of components) {
      const product = componentProducts.find(p => p.id === comp.product_id)
      if (product) {
        totalBuyHt += Number(product.buy_price_ht) * comp.quantity
        totalBuyTtc += Number(product.buy_price_ttc) * comp.quantity
        totalSellPrice += (Number(product.sell_price) * comp.quantity)
      }
    }

    // Add kit level installation cost to sell price
    totalSellPrice += data.installation_cost

    // Update the kit product
    await query(
      `
      UPDATE products 
      SET name = $1, category_id = NULL, tax_id = $2, buy_price_ht = $3, buy_price_ttc = $4, sell_price = $5, installation_cost = $6, updated_by = $7, updated_at = NOW()
      WHERE id = $8
    `,
      [name, tax_id, totalBuyHt, totalBuyTtc, totalSellPrice, data.installation_cost, session.id, id]
    )

    // Delete existing components and re-insert
    await query(`DELETE FROM product_components WHERE kit_product_id = $1`, [id])

    for (const comp of components) {
      await query(
        `INSERT INTO product_components (kit_product_id, component_product_id, quantity) VALUES ($1, $2, $3)`,
        [id, comp.product_id, comp.quantity]
      )
    }

    return { success: true }
  } catch (error) {
    console.error("Update kit error:", error)
    return { success: false, error: "Failed to update kit" }
  }
}

export async function getKitComponents(kitId: number): Promise<ProductComponent[]> {
  try {
    const result = await query<ProductComponent>(
      `
      SELECT 
        pc.id,
        pc.kit_product_id,
        pc.component_product_id,
        pc.quantity,
        p.name as component_name,
        p.sell_price as component_price,
        t.rate as component_tax_rate
      FROM product_components pc
      JOIN products p ON pc.component_product_id = p.id
      LEFT JOIN tax t ON p.tax_id = t.id
      WHERE pc.kit_product_id = $1
      ORDER BY p.name
    `,
      [kitId]
    )

    return result
  } catch (error) {
    console.error("Get kit components error:", error)
    return []
  }
}
