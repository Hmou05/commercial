import { getDb } from "@/lib/drizzle"
import { customerProjects } from "@/drizzle/schema"
import { eq } from "drizzle-orm"
import { getFocus } from "@/lib/focus-server"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Customer, Product } from "@/lib/types"
import { InvoiceCreator } from "./invoice-creator"
import { getValidatedDeliveryNotes } from "../actions"
import PageHeader from "@/components/layout/PageHeader"

async function getCustomers() {
  return await query<Customer>(`
    SELECT * FROM customers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; warehouse_stocks: any[] }>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate,
           COALESCE((
               SELECT json_agg(json_build_object('warehouse_id', warehouse_id, 'qty', qty))
               FROM stock WHERE product_id = p.id
           ), '[]') as warehouse_stocks
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}

async function getWarehouses() {
  return await query<any>(`SELECT * FROM warehouses ORDER BY name`)
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>
}) {
  const { project: projectId } = await searchParams

  const focus = await getFocus()
  const project =
    projectId && UUID_RE.test(projectId)
      ? (await getDb()
            .select({ id: customerProjects.id, title: customerProjects.title, customerId: customerProjects.customerId })
            .from(customerProjects)
            .where(eq(customerProjects.id, projectId))
            .limit(1))[0] ?? null
      : null

  const [customers, products, validatedDeliveryNotes, warehouses] = await Promise.all([
    getCustomers(),
    getProducts(),
    getValidatedDeliveryNotes(),
    getWarehouses(),
  ])

  const projectContext = project
    ? { id: project.id, title: project.title, customer_id: project.customerId }
    : null

  return (
    <div className="space-y-6">
      <PageHeader title="New Invoice" description="Create a new manual invoice" />
      <InvoiceCreator
        customers={customers}
        products={products}
        validatedDeliveryNotes={validatedDeliveryNotes}
        warehouses={warehouses}
        defaultCustomerId={focus?.kind === "customer" ? focus.id : null}
        project={projectContext}
      />
    </div>
  )
}
