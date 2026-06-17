import { query } from "@/lib/db"
import type { PurchaseOrder } from "@/lib/types"
import { OrdersClient } from "./orders-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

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
  const session = await requirePermission("manage_orders")
  const orders = await getOrders()

  return (
    <div className="space-y-6">
      <PageHeader title="Purchase Orders" description="Manage and track your purchase orders with suppliers." />
      <OrdersClient orders={orders} />
    </div>
  )
}
