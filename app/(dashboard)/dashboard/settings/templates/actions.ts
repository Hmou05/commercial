"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import {
  DOC_TYPES,
  validateTemplateSpec,
  type TemplateSpec,
} from "@/lib/document-templates"

/** Shape posted by the template builder editor. */
export interface SaveTemplatePayload {
  id?: string | null
  name: string
  documentType: string
  isDefault: boolean
  spec: unknown
}

export async function saveTemplate(payload: SaveTemplatePayload) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  if (typeof payload?.name !== "string" || payload.name.trim().length === 0) {
    return { success: false, error: "Le nom du modèle est requis." }
  }
  if (!DOC_TYPES.includes(payload.documentType as never)) {
    return { success: false, error: "Type de document inconnu." }
  }

  const validated = validateTemplateSpec(payload.spec)
  if (!validated.ok) {
    return { success: false, error: `Modèle invalide : ${validated.error}` }
  }
  const spec: TemplateSpec = validated.spec

  try {
    if (payload.isDefault) {
      // Only one default per document type.
      await query(
        `UPDATE document_templates SET is_default = false WHERE document_type = $1`,
        [payload.documentType],
      )
    }

    const content = JSON.stringify(spec)
    const name = payload.name.trim()

    if (payload.id) {
      await query(
        `UPDATE document_templates
         SET name = $1, document_type = $2, content_html = $3, is_default = $4
         WHERE id = $5`,
        [name, payload.documentType, content, payload.isDefault, payload.id],
      )
    } else {
      await query(
        `INSERT INTO document_templates (name, document_type, content_html, is_default, created_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [name, payload.documentType, content, payload.isDefault, session.id],
      )
    }

    revalidatePath("/dashboard/settings/templates")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message ?? "Erreur d'enregistrement" }
  }
}

export async function deleteTemplate(id: string) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    await query(`DELETE FROM document_templates WHERE id = $1`, [id])
    revalidatePath("/dashboard/settings/templates")
    return { success: true }
  } catch {
    return { success: false, error: "Le modèle ne peut pas être supprimé." }
  }
}
