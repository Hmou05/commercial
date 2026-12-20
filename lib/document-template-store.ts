import { desc, eq } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { documentTemplates } from "@/drizzle/schema"
import { parseTemplateSpec, type DocType, type TemplateSpec } from "@/lib/document-templates"

/**
 * Server-side store for document templates. Kept apart from the pure
 * spec module (lib/document-templates.ts) so client components can import
 * the spec types/registry without dragging pg into the browser bundle.
 */

/**
 * The default template of a document type: is_default first, then newest.
 * Returns the parsed spec, or null when none exists or anything fails —
 * pages then fall back to the classic layout, never 500 on the template.
 */
export async function getTemplateForType(docType: DocType): Promise<TemplateSpec | null> {
  try {
    const db = getDb()
    const rows = await db
      .select({ contentHtml: documentTemplates.contentHtml })
      .from(documentTemplates)
      .where(eq(documentTemplates.documentType, docType))
      .orderBy(desc(documentTemplates.isDefault), desc(documentTemplates.createdAt))
      .limit(1)

    if (rows.length === 0) return null
    return parseTemplateSpec(
      typeof rows[0].contentHtml === "string" ? JSON.parse(rows[0].contentHtml) : undefined,
    )
  } catch (error) {
    console.error(`Error loading template for ${docType}:`, error)
    return null
  }
}
