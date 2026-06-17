
import { query } from "@/lib/db"
import type { Supplier } from "@/lib/types"
import { SupplierBalanceClient } from "./balance-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getSupplierBalances() {
    const suppliers = await query<Supplier>(`
    SELECT id, name, balance, type, phone, email, ice
    FROM suppliers
    WHERE balance != 0
    ORDER BY balance DESC
  `)
    return suppliers
}

export default async function SupplierBalancePage() {
    const session = await requirePermission("manage_invoices")
    const suppliers = await getSupplierBalances()

    return (
        <div className="space-y-6">
            <PageHeader title="Supplier Balance" description="View outstanding balances with suppliers." />
            <SupplierBalanceClient data={suppliers} />
        </div>
    )
}
