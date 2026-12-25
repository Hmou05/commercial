import { getDb } from "@/lib/drizzle"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { customers, suppliers } from "@/drizzle/schema"
import { asc } from "drizzle-orm"
import PageHeader from "@/components/layout/PageHeader"
import { RoutePlanner, type PartnerStop } from "./tools-client"

// Read path split by rule: partner base data — a new read path — goes
// through Drizzle; the money aggregates are a money flow, so they stay on
// raw parameterized SQL. Both share the same pooled connection.
async function getPartners(): Promise<PartnerStop[]> {
    const db = getDb()
    const partnerRows = await db
        .select({
            id: customers.id,
            name: customers.name,
            address: customers.address,
            phone: customers.phone,
            latitude: customers.latitude,
            longitude: customers.longitude,
        })
        .from(customers)
        .orderBy(asc(customers.name))

    const supplierRows = await db
        .select({
            id: suppliers.id,
            name: suppliers.name,
            address: suppliers.address,
            phone: suppliers.phone,
            latitude: suppliers.latitude,
            longitude: suppliers.longitude,
        })
        .from(suppliers)
        .orderBy(asc(suppliers.name))

    const arrears = await query<{
        customer_id: string
        unpaid_invoices: number
        outstanding: number
    }>(`
        SELECT customer_id,
               COUNT(*)::int AS unpaid_invoices,
               COALESCE(SUM(total_ttc - amount_paid), 0) AS outstanding
        FROM sales_invoices
        WHERE status IN ('unpaid', 'partial', 'overdue')
          AND customer_id IS NOT NULL
        GROUP BY customer_id
    `)
    const outstandingByCustomer = new Map(
        arrears.map((row) => [row.customer_id, row]),
    )

    const openOrders = await query<{
        supplier_id: string
        open_orders: number
    }>(`
        SELECT supplier_id, COUNT(*)::int AS open_orders
        FROM purchase_orders
        WHERE status = 'ordered'
          AND supplier_id IS NOT NULL
        GROUP BY supplier_id
    `)
    const openOrdersBySupplier = new Map(
        openOrders.map((row) => [row.supplier_id, row.open_orders]),
    )

    const stops: PartnerStop[] = [
        ...partnerRows.map((row) => {
            const arrear = outstandingByCustomer.get(row.id)
            return {
                kind: "customer" as const,
                id: row.id,
                name: row.name,
                address: row.address ?? "",
                phone: row.phone ?? "",
                latitude: row.latitude,
                longitude: row.longitude,
                unpaidInvoices: arrear?.unpaid_invoices ?? 0,
                outstanding: arrear ? Number(arrear.outstanding) : 0,
                openOrders: 0,
            }
        }),
        ...supplierRows.map((row) => ({
            kind: "supplier" as const,
            id: row.id,
            name: row.name,
            address: row.address ?? "",
            phone: row.phone ?? "",
            latitude: row.latitude,
            longitude: row.longitude,
            unpaidInvoices: 0,
            outstanding: 0,
            openOrders: openOrdersBySupplier.get(row.id) ?? 0,
        })),
    ]
    return stops
}

// Depot start point of the tour, saved per user under settings('tools').
async function getDepot(): Promise<{ latitude: number; longitude: number } | null> {
    const session = await getSession()
    if (!session) {
        return null
    }
    try {
        const rows = await query<{ settings: Record<string, unknown> }>(
            `SELECT settings FROM settings WHERE user_id = $1 AND category = 'tools'`,
            [session.id],
        )
        const depot = rows[0]?.settings?.depot as
            | { latitude: number; longitude: number }
            | undefined
        if (
            depot &&
            typeof depot.latitude === "number" &&
            typeof depot.longitude === "number"
        ) {
            return depot
        }
    } catch (error) {
        console.error("Failed to read tools settings:", error)
    }
    return null
}

export default async function ToolsPage() {
    const [partners, depot] = await Promise.all([getPartners(), getDepot()])

    return (
        <div className="space-y-6">
            <PageHeader
                title="Planificateur de tournées"
                description="Placez clients et fournisseurs sur la carte, sélectionnez les arrêts et trouvez l'ordre de visite le plus court pour encaisser et livrer."
            />
            <RoutePlanner partners={partners} initialDepot={depot} />
        </div>
    )
}
