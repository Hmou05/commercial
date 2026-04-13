import { query } from "@/lib/db"
import type { PurchaseOrder } from "@/lib/types"
import { OrdersClient } from "./orders-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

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
      <PageHeader title="Purchase Orders" description="Manage orders to suppliers" />
      <OrdersClient orders={orders} />
    </div>
  )
}
