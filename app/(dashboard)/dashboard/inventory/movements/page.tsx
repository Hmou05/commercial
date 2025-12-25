import { getProductsWithStock } from "./actions"
import { MovementsClient } from "./movements-client"

export default async function MovementsPage() {
  const products = await getProductsWithStock()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Mouvements de Stock</h1>
        <p className="text-muted-foreground">Consultez les entrées et sorties de stock par produit</p>
      </div>
      <MovementsClient products={products} />
    </div>
  )
}
