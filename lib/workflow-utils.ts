import { query } from "./db"

/**
 * Create a document relationship to track workflow
 */
export async function createDocumentRelationship(
  parentType: string,
  parentId: number | string,
  childType: string,
  childId: number | string,
  userId: number | string,
): Promise<void> {
  await query(
    `
    INSERT INTO DocumentRelationship (
      parent_document_type, parent_document_id,
      child_document_type, child_document_id, created_by
    )
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (parent_document_type, parent_document_id, child_document_type, child_document_id)
    DO NOTHING
    `,
    [parentType, parentId, childType, childId, userId],
  )
}

/**
 * Get products from a parent document to auto-populate child document
 */
export async function getProductsFromParentDocument(documentType: string, documentId: number): Promise<any[]> {
  let tableName: string
  let foreignKey: string

  switch (documentType) {
    case "Quote":
      tableName = "quote_items"
      foreignKey = "quote_id"
      break
    case "OrderNote":
      tableName = "purchase_order_items"
      foreignKey = "order_id" // Verify this column name
      break
    case "CustomerDeliveryNote":
      tableName = "sales_delivery_note_items"
      foreignKey = "delivery_note_id"
      break
    case "SupplierDeliveryNote":
      tableName = "purchase_delivery_note_items"
      foreignKey = "delivery_no_id" // Check this column name, usually delivery_note_id
      break
    default:
      return []
  }

  const products = await query(
    `
    SELECT 
      p.id as product_id,
      p.name as product_name,
      dp.qty as qte,
      dp.price,
      dp.total as total_amount
    FROM ${tableName} dp
    JOIN products p ON dp.product_id = p.id
    WHERE dp.${foreignKey} = $1
    ORDER BY dp.order_no
    `,
    [documentId],
  )

  return products
}

/**
 * Get parent entity (customer/supplier) from a parent document
 */
export async function getEntityFromParentDocument(
  documentType: string,
  documentId: number | number,
): Promise<{ entityId: number; entityType: "customer" | "supplier" } | null> {
  let query_str: string
  let entityType: "customer" | "supplier"

  switch (documentType) {
    case "Quote":
      query_str = "SELECT customer_id as entity_id FROM quotes WHERE id = $1"
      entityType = "customer"
      break
    case "CustomerDeliveryNote":
      query_str = "SELECT customer_id as entity_id FROM sales_delivery_notes WHERE id = $1"
      entityType = "customer"
      break
    case "OrderNote":
      query_str = "SELECT supplier_id as entity_id FROM purchase_orders WHERE id = $1"
      entityType = "supplier"
      break
    case "SupplierDeliveryNote":
      query_str = "SELECT supplier_id as entity_id FROM purchase_delivery_notes WHERE id = $1"
      entityType = "supplier"
      break
    default:
      return null
  }

  const result = await query<{ entity_id: number }>(query_str, [documentId])

  if (result.length === 0) return null

  return {
    entityId: result[0].entity_id,
    entityType,
  }
}
