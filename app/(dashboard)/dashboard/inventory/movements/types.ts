export interface Product {
    id: string
    name: string
    category_name: string | null
    total_stock: number
    buy_price_ht: number
    buy_price_ttc: number
    sell_price: number
}

export interface SupplierMovement {
    id: string
    delivery_note_id: string
    delivery_note_number: number
    supplier_id: string
    supplier_name: string
    qty: number
    price: number
    total: number
    date: string
}

export interface CustomerMovement {
    id: string
    delivery_note_id: string
    delivery_note_number: number
    customer_id: string
    customer_name: string
    qty: number
    price: number
    total: number
    date: string
}

// Unified shape shared by supplier and customer movement rows
export interface MovementRow {
    id: string
    date: string
    name: string
    deliveryNoteId: string
    deliveryNoteNumber: number
    qty: number
    price: number
    total: number
}
