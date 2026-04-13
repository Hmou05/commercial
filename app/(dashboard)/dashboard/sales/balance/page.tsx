
import { query } from "@/lib/db"
import type { Customer } from "@/lib/types"
import { CustomerBalanceClient } from "./balance-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

async function getCustomerBalances() {
    const customers = await query<Customer>(`
    SELECT id, name, balance, type, phone, email, ice
    FROM customers
    WHERE balance != 0
    ORDER BY balance DESC
  `)
    return customers
}

export default async function CustomerBalancePage() {
    const customers = await getCustomerBalances()

    return (
        <div className="space-y-6">
            <PageHeader title="Solde Clientèle" description="État des soldes impayés par client" />
            <CustomerBalanceClient data={customers} />
        </div>
    )
}
