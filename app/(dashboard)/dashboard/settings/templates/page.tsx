import { query } from "@/lib/db"
import { TemplateBuilder } from "./template-builder"
import PageHeader from "@/components/layout/PageHeader"


export default async function TemplatesPage() {
  const templates = await query(`
    SELECT * FROM document_templates ORDER BY created_at DESC
  `)

  return (
    <div className="space-y-6">
      <PageHeader title="Modèles de documents" description="Éditeur de modèles pour factures, devis et bons de livraison." />
      <TemplateBuilder initialTemplates={templates} />
    </div>
  )
}
