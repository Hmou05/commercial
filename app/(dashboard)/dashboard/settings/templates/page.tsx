import { query } from "@/lib/db"
import { TemplateBuilder } from "./template-builder"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"


export default async function TemplatesPage() {
  const session = await requirePermission("manage_settings")
  const templates = await query(`
    SELECT * FROM document_templates ORDER BY created_at DESC
  `)

  return (
    <div className="space-y-6">
      <PageHeader title="Document Templates" description="Interactive drag and drop builder for Invoices, Quotes, and BLs." />
      <TemplateBuilder initialTemplates={templates} />
    </div>
  )
}
