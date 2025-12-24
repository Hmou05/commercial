import { query } from "@/lib/db"
import type { PurchaseOrder } from "@/lib/types"
import { OrdersClient } from "./orders-client"

interface OrderWithSupplier extends PurchaseOrder {
  supplier_name: string
}

async function getOrders() {
  const orders = await query<OrderWithSupplier>(`
    SELECT o.*, s.name as supplier_name
    FROM purchase_orders o
    JOIN suppliers s ON o.supplier_id = s.id
    ORDER BY o.created_at DESC
  `)
  return orders
}

export default async function OrdersPage() {
  const orders = await getOrders()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Purchase Orders</h1>
        <p className="text-muted-foreground">Manage orders to suppliers</p>
      </div>
      <OrdersClient orders={orders} />
    </div>
  )
}
