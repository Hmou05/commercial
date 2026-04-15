"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function saveTemplate(data: any) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    if (data.is_default) {
        // Unset others
        await query(`UPDATE document_templates SET is_default = false WHERE document_type = $1`, [data.document_type]);
    }

    if (data.id) {
        await query(`
            UPDATE document_templates SET name=$1, document_type=$2, content_html=$3, is_default=$4
            WHERE id = $5
          `, [data.name, data.document_type, data.content_html, data.is_default, data.id])
    } else {
        await query(`
            INSERT INTO document_templates (name, document_type, content_html, is_default, created_by)
            VALUES ($1, $2, $3, $4, $5)
          `, [data.name, data.document_type, data.content_html, data.is_default, session.id])
    }
    
    revalidatePath("/dashboard/settings/templates")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteTemplate(id: number) {
  try {
    await query(`DELETE FROM document_templates WHERE id = $1`, [id])
    revalidatePath("/dashboard/settings/templates")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: "Template cannot be deleted" }
  }
}
