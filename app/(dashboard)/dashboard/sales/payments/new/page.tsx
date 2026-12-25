import { getDb } from "@/lib/drizzle"
import { customerProjects } from "@/drizzle/schema"
import { eq } from "drizzle-orm"
import { getFocus } from "@/lib/focus-server"
import { query, queryOne } from "@/lib/db"
import type { SalesInvoice, PaymentMethod } from "@/lib/types"
import { PaymentForm } from "../payment-form"
import PageHeader from "@/components/layout/PageHeader"

interface LocalInvoiceOption extends SalesInvoice {
  customer_name: string
}

async function getUnpaidInvoices(projectId?: string | null): Promise<LocalInvoiceOption[]> {
  if (projectId) {
    return await query<LocalInvoiceOption>(
      `
      SELECT
        si.*,
        c.name as customer_name
      FROM sales_invoices si
      JOIN customers c ON si.customer_id = c.id
      WHERE si.project_id = $1 AND si.status != 'paid' AND si.total_ttc > si.amount_paid
      ORDER BY si.created_at DESC
    `,
      [projectId],
    )
  }
  return await query<LocalInvoiceOption>(`
    SELECT
      si.*,
      c.name as customer_name
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.id
    WHERE si.status != 'paid' AND si.total_ttc > si.amount_paid
    ORDER BY si.created_at DESC
  `)
}

async function getPaymentMethods(): Promise<PaymentMethod[]> {
  return ['cash', 'card', 'bank', 'cheque', 'LCN']
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string; project?: string }>
}) {
  const { invoice, project: projectId } = await searchParams
  const preselectedInvoiceId = invoice || undefined

  const focus = await getFocus()
  const validProjectId = projectId && UUID_RE.test(projectId) ? projectId : null
  const project = validProjectId
    ? (await getDb()
          .select({ id: customerProjects.id, title: customerProjects.title })
          .from(customerProjects)
          .where(eq(customerProjects.id, validProjectId))
          .limit(1))[0] ?? null
    : null

  // Focus mode: the focused customer is preselected unless a project context
  // fixes the set of invoices (a project already belongs to one customer).
  let focusedCustomer: { id: string; name: string } | null = null
  if (focus?.kind === "customer" && !project) {
    const row = await queryOne<{ id: string; name: string }>(
      `SELECT id, name FROM customers WHERE id = $1`,
      [focus.id],
    )
    focusedCustomer = row ?? null
  }

  const [invoices, paymentMethods] = await Promise.all([
    getUnpaidInvoices(validProjectId),
    getPaymentMethods(),
  ])

  const pageTitle = project ? `New Payment — ${project.title}` : "New Payment"

  return (
    <div className="space-y-6">
      <PageHeader title={pageTitle} description="Record a payment for a customer invoice" />
      <PaymentForm
        invoices={invoices}
        paymentMethods={paymentMethods}
        preselectedInvoiceId={preselectedInvoiceId}
        defaultCustomerId={focusedCustomer?.id ?? null}
        defaultCustomerName={focusedCustomer?.name ?? null}
      />
    </div>
  )
}
