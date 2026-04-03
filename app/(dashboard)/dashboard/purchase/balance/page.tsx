
import { query } from "@/lib/db"
import type { Supplier } from "@/lib/types"
import { SupplierBalanceClient } from "./balance-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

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
    const suppliers = await getSupplierBalances()

    return (
        <div className="space-y-6">
            <PageHeader title="Solde Fournisseur" description="État des soldes dus aux fournisseurs" />
            <SupplierBalanceClient data={suppliers} />
        </div>
    )
}
