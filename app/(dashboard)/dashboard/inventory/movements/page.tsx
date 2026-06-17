import PageHeader from "@/components/layout/PageHeader"
import { getProductsWithStock } from "./actions"
import { MovementsClient } from "./movements-client"
import { requirePermission } from "@/lib/auth"

export default async function MovementsPage() {
  const session = await requirePermission("manage_inventory")
  const products = await getProductsWithStock()

  return (
    <div className="space-y-6">
      <PageHeader title="Movements" description="View and manage inventory movements." />
      <MovementsClient products={products} />
    </div>
  )
}
