import PageHeader from "@/components/layout/PageHeader"
import { getProductsWithStock } from "./actions"
import { MovementsClient } from "./movements-client"

export default async function MovementsPage() {
  const products = await getProductsWithStock()

  return (
    <div className="space-y-6">
      <PageHeader title="Movements" description="View and manage inventory movements." />
      <MovementsClient products={products} />
    </div>
  )
}
