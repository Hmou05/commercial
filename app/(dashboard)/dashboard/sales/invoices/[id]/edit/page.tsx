import { notFound } from "next/navigation"
import { query } from "@/lib/db"
import { PRODUCT_COLUMNS } from "@/lib/product-columns"
import { InvoiceForm } from "../../invoice-form"
import type { Customer, Product } from "@/lib/types"

async function getInvoice(id: number) {
  const invoice = await query<any>(`
    SELECT 
      si.*,
      json_agg(
        json_build_object(
          'id', sii.id,
          'product_id', sii.product_id,
          'qty', sii.qty,
          'price', sii.price,
          'total', sii.total,
          'order_no', sii.order_no
        ) ORDER BY sii.order_no
      ) FILTER (WHERE sii.id IS NOT NULL) as items,
      (
        SELECT array_agg(parent_id)
        FROM document_relationships
        WHERE child_id = si.id 
        AND type = 'invoice_delivery_note'
      ) as source_dn_ids
    FROM sales_invoices si
    LEFT JOIN sales_invoice_items sii ON si.id = sii.invoice_id
    WHERE si.id = $1
    GROUP BY si.id
  `, [id])

  return invoice[0] || null
}

async function getCustomers() {
  return await query<Customer>(`SELECT * FROM customers ORDER BY name`)
}

async function getProducts() {
  return await query<Product & { tax_rate: number; warehouse_stocks: any[] }>(`
    SELECT ${PRODUCT_COLUMNS}, t.rate as tax_rate,
           COALESCE((
               SELECT json_agg(json_build_object('warehouse_id', warehouse_id, 'qty', qty))
               FROM stock WHERE product_id = p.id
           ), '[]') as warehouse_stocks
    FROM products p
    JOIN tax t ON p.tax_id = t.id
    ORDER BY p.name
  `)
}

async function getValidatedDeliveryNotes() {
  // For edit mode, we might want to include the DNs already linked to this invoice, 
  // plus any available ones? 
  // Or just the ones linked.
  // If we want to allow ADDING more DNs, we need all valid ones.
  // But logic usually restricts changing source once created. 
  // For now, let's fetch all 'validated' ones to match 'New' page logic, 
  // but typically you shouldn't unlink DNs easily involved in stock calcs.
  return await query<any>(`
      SELECT * FROM sales_delivery_notes 
      WHERE status = 'validated' 
      ORDER BY date DESC
    `)
}

async function getWarehouses() {
  return await query<any>(`SELECT * FROM warehouses ORDER BY name`)
}

export default async function EditInvoicePage({ params }: { params: Promise<{ id: number }> }) {
  const { id } = await params

  const [invoice, customers, products, validatedDeliveryNotes, warehouses] = await Promise.all([
    getInvoice(id),
    getCustomers(),
    getProducts(),
    getValidatedDeliveryNotes(),
    getWarehouses(),
  ])

  if (!invoice) {
    notFound()
  }

  // Transform invoice data to match IntialData expected by Form
  const initialData = {
    ...invoice,
    sourceDeliveryNoteIds: invoice.source_dn_ids || [],
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Edit Invoice</h1>
        <p className="text-muted-foreground">Manage invoice details</p>
      </div>
      <InvoiceForm
        customers={customers}
        products={products}
        validatedDeliveryNotes={validatedDeliveryNotes}
        initialData={initialData}
        warehouses={warehouses}
      />
    </div>
  )
}
