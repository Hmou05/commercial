import { query } from "@/lib/db"
import { SupplierDeliveryNotesClient } from "./delivery-notes-client"

interface DeliveryNoteWithDetails {
  id: string
  delivery_note_number: string
  supplier_id: string
  supplier_name: string
  total_ttc: number
  total: number
  status: string
  created_at: string
}

async function getDeliveryNotes() {
  const notes = (await query<DeliveryNoteWithDetails>(`
    SELECT dn.*, s.name as supplier_name
    FROM purchase_delivery_notes dn
    JOIN suppliers s ON dn.supplier_id = s.id
    ORDER BY dn.created_at DESC
  `)) as any[]
  return notes
}

export default async function SupplierDeliveryNotesPage() {
  const deliveryNotes = await getDeliveryNotes()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Supplier Delivery Notes</h1>
        <p className="text-muted-foreground">Track product deliveries from suppliers</p>
      </div>
      <SupplierDeliveryNotesClient deliveryNotes={deliveryNotes} />
    </div>
  )
}
