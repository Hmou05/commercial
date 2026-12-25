import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import type { Supplier, Product, PurchaseOrder } from "@/lib/types"
import { OrderForm } from "../../order-form"

async function getOrder(id: string) {
    const result = await query<PurchaseOrder & { items: any[] }>(
        `
    SELECT 
      o.*,
      json_agg(
        json_build_object(
          'id', oi.id,
          'product_id', oi.product_id,
          'qty', oi.qty,
          'price', oi.price,
          'order_no', oi.order_no
        ) ORDER BY oi.order_no
      ) FILTER (WHERE oi.id IS NOT NULL) as items
    FROM purchase_orders o
    LEFT JOIN purchase_order_items oi ON o.id = oi.order_id
    WHERE o.id = $1
    GROUP BY o.id
  `,
        [id],
    )
    return result[0] || null
}

async function getSuppliers() {
    return await query<Supplier>(`SELECT * FROM suppliers ORDER BY name`)
}

async function getProducts() {
    return await query<Product & { tax_rate: number }>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}


export default async function EditOrderPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params

    const [order, suppliers, products] = await Promise.all([
        getOrder(id),
        getSuppliers(),
        getProducts()
    ])

    if (!order) {
        notFound()
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold">Edit Purchase Order {order.order_number}</h1>
                <p className="text-muted-foreground">Update purchase order details</p>
            </div>
            <OrderForm
                suppliers={suppliers}
                products={products}
                initialData={order}
            />
        </div>
    )
}
