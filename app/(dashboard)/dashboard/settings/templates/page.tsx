import { getDb } from "@/lib/drizzle"
import { documentTemplates } from "@/drizzle/schema"
import { desc } from "drizzle-orm"
import { TemplateBuilder, type TemplateListItem } from "./template-builder"
import PageHeader from "@/components/layout/PageHeader"

export default async function TemplatesPage() {
  const db = getDb()
  const templates = await db
    .select({
      id: documentTemplates.id,
      name: documentTemplates.name,
      documentType: documentTemplates.documentType,
      contentHtml: documentTemplates.contentHtml,
      isDefault: documentTemplates.isDefault,
      createdAt: documentTemplates.createdAt,
    })
    .from(documentTemplates)
    .orderBy(desc(documentTemplates.createdAt))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Modèles de documents"
        description="Composez la mise en page de vos factures, devis et bons : chaque société a son design."
      />
      <TemplateBuilder initialTemplates={templates as TemplateListItem[]} />
    </div>
  )
}
