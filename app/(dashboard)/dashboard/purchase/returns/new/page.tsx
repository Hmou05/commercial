import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import type { ImportableDeliveryNote } from "./supplier-return-form"
import SupplierReturnForm from "./supplier-return-form"
import PageHeader from "@/components/layout/PageHeader"

async function getSuppliers() {
  const suppliers = await query<{ id: string; name: string }>(
    `SELECT id, name FROM suppliers ORDER BY name`,
  )
  return suppliers
}

async function getProducts() {
  const products = (await query<{ id: string; name: string; price_ttc: number }>(
    `SELECT id, name, buy_price_ttc FROM products ORDER BY name`,
  )) as any[]
  return products
}

async function getDeliveryNotes(): Promise<ImportableDeliveryNote[]> {
  const notes = await query<any>(`
    SELECT dn.id, dn.delivery_note_number, dn.delivery_note_id, dn.supplier_id as entity_id,
           s.name as entity_name, dn.date, dn.total_ttc, dn.status, dn.warehouse_id
    FROM purchase_delivery_notes dn
    JOIN suppliers s ON dn.supplier_id = s.id
    ORDER BY dn.created_at DESC
  `)
  return notes as ImportableDeliveryNote[]
}

export default async function NewSupplierReturnPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const [suppliers, products, notes] = await Promise.all([getSuppliers(), getProducts(), getDeliveryNotes()])

  return (
    <div className="space-y-6">
      <PageHeader title="New Supplier Return" description="Create a return to supplier" />
      <SupplierReturnForm suppliers={suppliers} products={products} notes={notes} />
    </div>
  )
}
