"use server"

import { getSession } from "@/lib/auth"
import { importCsv, templateCsv, type ImportType } from "@/lib/import-service"

const VALID: ImportType[] = ["customers", "suppliers", "products"]

export async function getImportTemplate(type: string): Promise<{ success: boolean; csv?: string; error?: string }> {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  if (!VALID.includes(type as ImportType)) {
    return { success: false, error: "Type d'import invalide." }
  }
  return { success: true, csv: templateCsv(type as ImportType) }
}

export async function importData(
  type: string,
  csvText: string,
): Promise<{ success: boolean; created?: number; failed?: number; errors?: string[]; error?: string }> {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  if (!VALID.includes(type as ImportType)) {
    return { success: false, error: "Type d'import invalide." }
  }
  if (!csvText?.trim()) {
    return { success: false, error: "Fichier vide." }
  }
  if (csvText.length > 10 * 1024 * 1024) {
    return { success: false, error: "Fichier trop volumineux (max 10 Mo)." }
  }

  return importCsv(type as ImportType, csvText)
}
