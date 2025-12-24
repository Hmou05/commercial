import { getProductsWithStock } from "./actions"
import { MovementsClient } from "./movements-client"

export default async function MovementsPage() {
  const products = await getProductsWithStock()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Stock Movements</h1>
        <p className="text-muted-foreground">View product movements by supplier and customer</p>
      </div>
      <MovementsClient products={products} />
    </div>
  )
}
