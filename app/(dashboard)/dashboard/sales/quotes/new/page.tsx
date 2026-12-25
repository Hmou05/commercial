import { getDb } from "@/lib/drizzle"
import { customerProjects } from "@/drizzle/schema"
import { getFocus } from "@/lib/focus-server"
import { eq } from "drizzle-orm"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Customer, Product } from "@/lib/types"
import { QuoteForm } from "../quote-form"
import PageHeader from "@/components/layout/PageHeader"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate, COALESCE(SUM(s.qty), 0) as stock
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    LEFT JOIN stock s ON p.id = s.product_id
    GROUP BY p.id, t.rate
    ORDER BY p.name
    `)
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>
}) {
  const { project: projectId } = await searchParams

  // Project context (from the project workspace) fixes the customer; focus
  // mode preselects the focused party otherwise. Both stay editable except
  // the client under a project (the document carries project_id).
  const focus = await getFocus()
  const project =
    projectId && UUID_RE.test(projectId)
      ? (await getDb()
            .select({ id: customerProjects.id, title: customerProjects.title, customerId: customerProjects.customerId })
            .from(customerProjects)
            .where(eq(customerProjects.id, projectId))
            .limit(1))[0] ?? null
      : null

  const [customers, products] = await Promise.all([getCustomers(), getProducts()])

  const projectContext = project
    ? { id: project.id, title: project.title, customer_id: project.customerId }
    : null

  return (
    <div className="space-y-6">
      <PageHeader title="New Quote" description="Create a new quotation for a customer" />
      <QuoteForm
        customers={customers}
        products={products}
        defaultCustomerId={focus?.kind === "customer" ? focus.id : null}
        project={projectContext}
      />
    </div>
  )
}
