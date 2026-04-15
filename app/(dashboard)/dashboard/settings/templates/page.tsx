import { query } from "@/lib/db"
import { TemplateBuilder } from "./template-builder"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function TemplatesPage() {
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
