export interface Product {
    id: number
    name: string
    category_name: string | null
    total_stock: number
    buy_price_ht: number
    buy_price_ttc: number
    sell_price: number
}

export interface SupplierMovement {
    id: number
    delivery_note_id: number
    delivery_note_number: number
    supplier_id: number
    supplier_name: string
    qty: number
    price: number
    total: number
    date: string
}

export interface CustomerMovement {
    id: number
    delivery_note_id: number
    delivery_note_number: number
    customer_id: number
    customer_name: string
    qty: number
    price: number
    total: number
    date: string
}

// Unified shape shared by supplier and customer movement rows
export interface MovementRow {
    id: number
    date: string
    name: string
    deliveryNoteId: number
    deliveryNoteNumber: number
    qty: number
    price: number
    total: number
}
