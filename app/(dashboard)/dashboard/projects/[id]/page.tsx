import { notFound } from "next/navigation"
import { query, queryOne } from "@/lib/db"
import type { CustomerProject, Quote } from "@/lib/types"
import { ProjectDetailClient } from "./project-detail-client"
import PageHeader from "@/components/layout/PageHeader"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type ProjectRow = CustomerProject

interface ProjectStats {
  budget_total: number
  quote_count: number
  quote_accepted_count: number
  delivered_total: number
  delivery_note_count: number
  invoiced_total: number
  invoice_count: number
  paid_total: number
  payment_count: number
}

type QuoteRow = Quote

interface DeliveryNoteRow {
  id: string
  delivery_note_number: number
  date: string
  total_ttc: number
  status: string
  invoiced: boolean
}

interface InvoiceRow {
  id: string
  invoice_number: number
  date: string
  due_date: string | null
  total_ttc: number
  amount_paid: number
  status: string
}

interface PaymentRow {
  id: string
  payment_number: number
  amount: number
  method: string
  created_at: string
  invoice_number: number | null
  invoice_count: number
}

async function getProject(id: string): Promise<ProjectRow | null> {
  return await queryOne<ProjectRow>(
    `
    SELECT
      p.id, p.customer_id, p.title, p.description, p.status, p.start_date, p.due_date, p.created_at,
      c.name AS customer_name
    FROM customer_projects p
    JOIN customers c ON c.id = p.customer_id
    WHERE p.id = $1
  `,
    [id],
  )
}

async function getStats(id: string): Promise<ProjectStats | null> {
  return await queryOne<ProjectStats>(
    `
    SELECT
      (SELECT COALESCE(SUM(total_ttc), 0) FROM quotes WHERE project_id = $1) AS budget_total,
      (SELECT COUNT(*) FROM quotes WHERE project_id = $1) AS quote_count,
      (SELECT COUNT(*) FROM quotes WHERE project_id = $1 AND status = 'accepted') AS quote_accepted_count,
      (SELECT COALESCE(SUM(total_ttc), 0) FROM sales_delivery_notes WHERE project_id = $1) AS delivered_total,
      (SELECT COUNT(*) FROM sales_delivery_notes WHERE project_id = $1) AS delivery_note_count,
      (SELECT COALESCE(SUM(total_ttc), 0) FROM sales_invoices WHERE project_id = $1) AS invoiced_total,
      (SELECT COUNT(*) FROM sales_invoices WHERE project_id = $1) AS invoice_count,
      (SELECT COALESCE(SUM(a.amount), 0)
         FROM customer_payment_allocations a
         JOIN sales_invoices i ON i.id = a.invoice_id
        WHERE i.project_id = $1) AS paid_total,
      (SELECT COUNT(DISTINCT pay.id)
         FROM customer_payments pay
         JOIN customer_payment_allocations a ON a.payment_id = pay.id
         JOIN sales_invoices i ON i.id = a.invoice_id
        WHERE i.project_id = $1) AS payment_count
  `,
    [id],
  )
}

async function getQuotes(id: string): Promise<QuoteRow[]> {
  return await query<QuoteRow>(
    `
    SELECT id, quote_number, title, date, total_ht, total_ttc, status
    FROM quotes WHERE project_id = $1
    ORDER BY date DESC, quote_number DESC
  `,
    [id],
  )
}

async function getDeliveryNotes(id: string): Promise<DeliveryNoteRow[]> {
  return await query<DeliveryNoteRow>(
    `
    SELECT id, delivery_note_number, date, total_ttc, status, invoiced
    FROM sales_delivery_notes WHERE project_id = $1
    ORDER BY date DESC, delivery_note_number DESC
  `,
    [id],
  )
}

async function getInvoices(id: string): Promise<InvoiceRow[]> {
  return await query<InvoiceRow>(
    `
    SELECT id, invoice_number, date, due_date, total_ttc, amount_paid, status
    FROM sales_invoices WHERE project_id = $1
    ORDER BY date DESC, invoice_number DESC
  `,
    [id],
  )
}

// Payments whose allocations touch at least one invoice of the project.
async function getPayments(id: string): Promise<PaymentRow[]> {
  return await query<PaymentRow>(
    `
    SELECT
      pay.id,
      pay.payment_number,
      pay.amount,
      pay.method,
      pay.created_at,
      (SELECT inv2.invoice_number
         FROM customer_payment_allocations a2
         JOIN sales_invoices inv2 ON inv2.id = a2.invoice_id
        WHERE a2.payment_id = pay.id AND inv2.project_id = $1
        ORDER BY inv2.date
        LIMIT 1) AS invoice_number,
      (SELECT COUNT(*)
         FROM customer_payment_allocations a2
         JOIN sales_invoices inv2 ON inv2.id = a2.invoice_id
        WHERE a2.payment_id = pay.id AND inv2.project_id = $1) AS invoice_count
    FROM customer_payments pay
    WHERE EXISTS (
      SELECT 1
      FROM customer_payment_allocations a
      JOIN sales_invoices inv ON inv.id = a.invoice_id
      WHERE a.payment_id = pay.id AND inv.project_id = $1
    )
    ORDER BY pay.created_at DESC
  `,
    [id],
  )
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: projectId } = await params

  if (!UUID_RE.test(projectId)) {
    notFound()
  }

  const [project, stats, quotes, deliveryNotes, invoices, payments] = await Promise.all([
    getProject(projectId),
    getStats(projectId),
    getQuotes(projectId),
    getDeliveryNotes(projectId),
    getInvoices(projectId),
    getPayments(projectId),
  ])

  if (!project || !stats) {
    notFound()
  }

  const hasDocuments =
    Number(stats.quote_count) + Number(stats.delivery_note_count) + Number(stats.invoice_count) > 0

  return (
    <div className="space-y-6">
      <PageHeader title={project.title} description={`Projet client · ${project.customer_name}`} />
      <ProjectDetailClient
        project={project}
        stats={stats}
        quotes={quotes}
        deliveryNotes={deliveryNotes}
        invoices={invoices}
        payments={payments}
        hasDocuments={hasDocuments}
      />
    </div>
  )
}
