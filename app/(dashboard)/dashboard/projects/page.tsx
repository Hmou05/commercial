import { query } from "@/lib/db"
import type { Customer, CustomerProject } from "@/lib/types"
import { ProjectsClient } from "./projects-client"
import PageHeader from "@/components/layout/PageHeader"

// One aggregate per project: the budget (quotes), its consumption
// (delivery notes — BLs are what reaches the budget), billing (invoices)
// and the money actually received (payment allocations spread on the
// project's invoices).
async function getProjects(): Promise<CustomerProject[]> {
  return await query<CustomerProject>(`
    SELECT
      p.id,
      p.customer_id,
      p.title,
      p.description,
      p.status,
      p.start_date,
      p.due_date,
      p.created_at,
      c.name AS customer_name,
      COALESCE(q.total, 0) AS budget_total,
      COALESCE(q.cnt, 0) AS quote_count,
      COALESCE(dn.total, 0) AS delivered_total,
      COALESCE(dn.cnt, 0) AS delivery_note_count,
      COALESCE(i.total, 0) AS invoiced_total,
      COALESCE(i.cnt, 0) AS invoice_count,
      COALESCE(paid.paid, 0) AS paid_total
    FROM customer_projects p
    JOIN customers c ON c.id = p.customer_id
    LEFT JOIN (
      SELECT project_id, SUM(total_ttc) AS total, COUNT(*) AS cnt
      FROM quotes GROUP BY project_id
    ) q ON q.project_id = p.id
    LEFT JOIN (
      SELECT project_id, SUM(total_ttc) AS total, COUNT(*) AS cnt
      FROM sales_delivery_notes GROUP BY project_id
    ) dn ON dn.project_id = p.id
    LEFT JOIN (
      SELECT project_id, SUM(total_ttc) AS total, COUNT(*) AS cnt
      FROM sales_invoices GROUP BY project_id
    ) i ON i.project_id = p.id
    LEFT JOIN (
      SELECT i.project_id, SUM(a.amount) AS paid
      FROM customer_payment_allocations a
      JOIN sales_invoices i ON i.id = a.invoice_id
      GROUP BY i.project_id
    ) paid ON paid.project_id = p.id
    ORDER BY p.created_at DESC
  `)
}

async function getCustomers() {
  return await query<Customer>(`SELECT * FROM customers ORDER BY name`)
}

export default async function ProjectsPage() {
  const [projects, customers] = await Promise.all([getProjects(), getCustomers()])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projets"
        description="Espaces projets par client : devis (budget), livraisons, factures et paiements au même endroit."
      />
      <ProjectsClient projects={projects} customers={customers} />
    </div>
  )
}
