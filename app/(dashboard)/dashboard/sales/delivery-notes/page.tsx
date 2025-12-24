import { query } from "@/lib/db"
import { DeliveryNotesClient } from "./delivery-notes-client"

interface DeliveryNoteWithDetails {
  id: string
  delivery_note_number: string
  customer_id: string
  customer_name: string
  total_ttc: number
  status: string
  created_at: string
}

async function getDeliveryNotes() {
  const notes = (await query<DeliveryNoteWithDetails>(`
    SELECT dn.*, c.name as customer_name
    FROM sales_delivery_notes dn
    JOIN customers c ON dn.customer_id = c.id
    ORDER BY dn.created_at DESC
  `)) as any[]
  return notes
}

export default async function DeliveryNotesPage() {
  const deliveryNotes = await getDeliveryNotes()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Customer Delivery Notes</h1>
        <p className="text-muted-foreground">Track product deliveries to customers</p>
      </div>
      <DeliveryNotesClient deliveryNotes={deliveryNotes} />
    </div>
  )
}
