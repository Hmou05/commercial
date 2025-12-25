import { query } from "@/lib/db"
import type { Supplier, Product } from "@/lib/types"
import { SupplierInvoiceForm } from "../invoice-form"

async function getSuppliers() {
  return await query<Supplier>(`
    SELECT * FROM suppliers ORDER BY name
  `)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; warehouse_stocks: any[] }>(`
    SELECT p.*, t.rate as tax_rate,
           COALESCE((
               SELECT json_agg(json_build_object('warehouse_id', warehouse_id, 'qty', qty))
               FROM stock WHERE product_id = p.id
           ), '[]') as warehouse_stocks
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}

// Define types locally since they might not be exported from lib/types
interface DeliveryNote {
  id: string
  delivery_note_number: number
  supplier_id: string
  date: string
  total_ttc: number
  products: any[]
}

async function getPendingDeliveryNotes() {
  return await query<DeliveryNote>(`
    SELECT 
      pdn.id, 
      pdn.delivery_note_number, 
      pdn.supplier_id, 
      pdn.date, 
      pdn.total_ttc,
      json_agg(
        json_build_object(
          'id', pdni.id,
          'product_id', pdni.product_id,
          'product_name', p.name,
          'qty', pdni.qty,
          'price', pdni.price,
          'total', pdni.total
        ) ORDER BY pdni.order_no
      ) as products
    FROM purchase_delivery_notes pdn
    LEFT JOIN purchase_delivery_note_items pdni ON pdn.id = pdni.delivery_note_id
    LEFT JOIN products p ON pdni.product_id = p.id
    WHERE pdn.status = 'received'
    AND pdn.id NOT IN (
      SELECT parent_document_id 
      FROM document_relationships 
      WHERE parent_document_type = 'purchase_delivery_notes' 
      AND child_document_type = 'purchase_invoices'
    )
    GROUP BY pdn.id
    ORDER BY pdn.date DESC
  `)
}

async function getWarehouses() {
  return await query<any>(`SELECT * FROM warehouses ORDER BY name`)
}

export default async function NewSupplierInvoicePage() {
  const [suppliers, products, deliveryNotes, warehouses] = await Promise.all([
    getSuppliers(),
    getProducts(),
    getPendingDeliveryNotes(),
    getWarehouses(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Supplier Invoice</h1>
        <p className="text-muted-foreground">Record a new invoice from a supplier</p>
      </div>
      <SupplierInvoiceForm
        suppliers={suppliers}
        products={products}
        deliveryNotes={deliveryNotes}
        warehouses={warehouses}
      />
    </div>
  )
}
