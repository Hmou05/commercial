import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"
import { getProductsWithStock } from "./actions"
import { MovementsClient } from "./movements-client"

export default async function MovementsPage() {
  const products = await getProductsWithStock()

  return (
    <div className="space-y-6">
      <PageHeader title="Mouvements de Stock" description="Consultez les entrées et sorties de stock par produit" />
      <MovementsClient products={products} />
    </div>
  )
}
