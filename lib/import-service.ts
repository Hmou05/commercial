"use server"

import { query } from "./db"

export async function parseCSV(csvContent: string): Promise<any[]> {
  const lines = csvContent.trim().split("\n")
  if (lines.length === 0) return []

  const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""))
  const data = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim().replace(/"/g, ""))
    const row: any = {}
    headers.forEach((header, index) => {
      row[header] = values[index] || ""
    })
    data.push(row)
  }

  return data
}

export async function importProducts(
  products: any[],
  userId: number,
): Promise<{ success: boolean; imported: number; failed: number; errors: string[] }> {
  let imported = 0
  let failed = 0
  const errors: string[] = []

  for (const product of products) {
    try {
      await query(
        `INSERT INTO products (name, type, purchaseprice, tax_id, created_by)
        VALUES ($1, $2, $3, $4, $5)`,
        [product.name, product.type_id, Number.parseFloat(product.purchaseprice) || 0, product.tax_id, userId],
      )
      imported++
    } catch (error) {
      failed++
      errors.push(`Failed to import ${product.name}: ${error}`)
    }
  }

  await query(
    `INSERT INTO import_history (import_type, file_name, records_imported, records_failed, status, imported_by)
    VALUES ('PRODUCTS', 'import.csv', $1, $2, 'COMPLETED', $3)`,
    [imported, failed, userId],
  )

  return { success: true, imported, failed, errors }
}

export async function importCustomers(
  customers: any[],
  userId: number,
): Promise<{ success: boolean; imported: number; failed: number; errors: string[] }> {
  let imported = 0
  let failed = 0
  const errors: string[] = []

  for (const customer of customers) {
    try {
      await query(
        `INSERT INTO customer (name, phone, email, address, ice, if_number, tarif, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          customer.name,
          customer.phone || null,
          customer.email || null,
          customer.address || null,
          customer.ice || null,
          customer.if_number || null,
          customer.tarif || null,
          userId,
        ],
      )
      imported++
    } catch (error) {
      failed++
      errors.push(`Failed to import ${customer.name}: ${error}`)
    }
  }

  await query(
    `INSERT INTO import_history (import_type, file_name, records_imported, records_failed, status, imported_by)
    VALUES ('CUSTOMERS', 'import.csv', $1, $2, 'COMPLETED', $3)`,
    [imported, failed, userId],
  )

  return { success: true, imported, failed, errors }
}

export async function importSuppliers(
  suppliers: any[],
  userId: number,
): Promise<{ success: boolean; imported: number; failed: number; errors: string[] }> {
  let imported = 0
  let failed = 0
  const errors: string[] = []

  for (const supplier of suppliers) {
    try {
      await query(
        `INSERT INTO supplier (name, phone, email, address, ice, if_number, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          supplier.name,
          supplier.phone || null,
          supplier.email || null,
          supplier.address || null,
          supplier.ice || null,
          supplier.if_number || null,
          userId,
        ],
      )
      imported++
    } catch (error) {
      failed++
      errors.push(`Failed to import ${supplier.name}: ${error}`)
    }
  }

  await query(
    `INSERT INTO import_history (import_type, file_name, records_imported, records_failed, status, imported_by)
    VALUES ('SUPPLIERS', 'import.csv', $1, $2, 'COMPLETED', $3)`,
    [imported, failed, userId],
  )

  return { success: true, imported, failed, errors }
}
