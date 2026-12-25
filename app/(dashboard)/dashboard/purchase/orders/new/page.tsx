import { getFocus } from "@/lib/focus-server"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Supplier, Product } from "@/lib/types"
import { OrderForm } from "../order-form"
import PageHeader from "@/components/layout/PageHeader"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number }>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}


export default async function NewOrderPage() {
  // Focus mode: the focused supplier is preselected.
  const focus = await getFocus()
  const [suppliers, products] = await Promise.all([getSuppliers(), getProducts()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Purchase Order" description="Create a new purchase order to send to your suppliers." />
      <OrderForm
        suppliers={suppliers}
        products={products}
        defaultSupplierId={focus?.kind === "supplier" ? focus.id : null}
      />
    </div>
  )
}
