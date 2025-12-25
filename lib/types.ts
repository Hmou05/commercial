// ===== ENUMS (Matching PostgreSQL Types) =====
export type PartnerType = "person" | "enterprise" | "association"
export type SalesQuoteStatus = "draft" | "accepted" | "rejected"
export type DeliveryNoteStatus = "draft" | "validated"
export type InvoiceStatus = "draft" | "paid" | "unpaid" | "partial"
export type PurchaseOrderStatus = "draft" | "ordered" | "received"
export type PurchaseDeliveryStatus = "received" | "pending"
export type PurchaseInvoiceStatus = "unpaid" | "paid" | "partial"
export type StockMovementType = "in" | "out"
export type StockMovementSource = "sale" | "purchase" | "manual"
export type PaymentMethod = "cash" | "card" | "bank" | "cheque"
export type PricingType = "fixed" | "percentage"

// ===== BASE TYPES =====
export interface BaseEntity {
  id: string
  created_at: string
  updated_at?: string | null
}


export interface AuditableEntity extends BaseEntity {
  created_by: string
  updated_by?: string | null
}

// ===== USER =====
export interface appuser extends BaseEntity {
  first_name: string
  last_name: string
  username: string
  email: string
  password?: string // Never send this to client
  role: "ADMIN" | "MANAGER" | "SALES" | "WAREHOUSE"
  is_active: boolean
}

export interface UserSession {
  id: string
  name: string
  first_name?: string
  last_name?: string
  email: string
  role: string
}

// ===== MAIN ENTITIES =====
export interface Customer extends AuditableEntity {
  name: string
  type: PartnerType
  ice?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
}

export interface Supplier extends AuditableEntity {
  name: string
  type: PartnerType
  ice?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
}

export interface Worker extends AuditableEntity {
  first_name: string
  last_name: string
  email?: string | null
  phone?: string | null
  role?: string | null
  salary: number
}

// ===== INVENTORY & STOCK =====
export interface Category extends AuditableEntity {
  name: string
}

export interface Tax extends BaseEntity {
  name: string
  rate: number
}

export interface Warehouse extends AuditableEntity {
  name: string
  location?: string | null
}

export interface Product extends AuditableEntity {
  category_id?: string | null
  name: string
  buy_price_ht: number
  buy_price_ttc: number
  pricing: PricingType
  percentage?: number
  sell_price: number
  tax_id?: string | null
  stock_alert: number
  // Joins
  category_name?: string
  tax_name?: string
  tax_rate?: number
  stock?: number
}


export interface Stock {
  warehouse_id: string
  product_id: string
  qty: number
  // Joins
  product_name?: string
  warehouse_name?: string
}

export interface StockMovement {
  id: string
  warehouse_id: string
  product_id: string
  qty: number
  type: StockMovementType
  source: StockMovementSource
  reference_id?: string | null
  created_at: string
  // Joins
  product_name?: string
  warehouse_name?: string
}

// ===== SALES DOCUMENTS =====
export interface Quote extends AuditableEntity {
  customer_id: string
  quote_number: number
  date: string
  validity_days: number
  notes?: string | null
  total_ht: number
  tva: string
  total_ttc: number
  status: SalesQuoteStatus
  // Joins
  customer_name?: string
}

export interface SalesDeliveryNote extends AuditableEntity {
  customer_id: string
  warehouse_id: string
  delivery_note_number: string
  date: string
  total_ht: number
  tva: number
  total_ttc: number
  notes?: string | null
  status: 'draft' | 'validated' | 'cancelled'
  // Joins
  customer_name?: string
  warehouse_name?: string
}

export interface SalesInvoice extends AuditableEntity {
  customer_id: string
  invoice_number: number
  date: string
  due_date?: string | null
  notes?: string | null
  total_ht: number
  total_tva: number
  total_ttc: number
  amount_paid: number
  status: InvoiceStatus
  // Joins
  customer_name?: string
}

export interface SalesReturn extends AuditableEntity {
  return_number: string
  customer_id: string
  warehouse_id: string
  status: 'draft' | 'validated'
  total_ht: number
  total_tva: number
  total_ttc: number
  reason?: string | null
  // Joins
  customer_name?: string
  warehouse_name?: string
}

// ===== PURCHASE DOCUMENTS =====
export interface PurchaseOrder extends AuditableEntity {
  order_number: string
  supplier_id: string
  date: string
  validity_days: number
  notes?: string | null
  total_ht: number
  total_ttc: number
  status: 'draft' | 'sent' | 'confirmed' | 'received' | 'cancelled'
  // Joins
  supplier_name?: string
}

export interface PurchaseDeliveryNote extends AuditableEntity {
  delivery_number: string
  supplier_id: string
  warehouse_id: string
  status: 'draft' | 'validated'
  total_ht: number
  total_ttc: number
  notes?: string | null
  // Joins
  supplier_name?: string
  warehouse_name?: string
}

export interface PurchaseInvoice extends AuditableEntity {
  invoice_number: string
  supplier_id: string
  notes?: string | null
  total_ht: number
  total_ttc: number
  amount_paid: number
  status: 'draft' | 'unpaid' | 'paid' | 'partial' | 'overdue'
  // Joins
  supplier_name?: string
}

export interface PurchaseReturn extends AuditableEntity {
  return_number: string
  supplier_id: string
  warehouse_id: string
  status: 'draft' | 'validated'
  total_ht: number
  total_ttc: number
  reason?: string | null
  // Joins
  supplier_name?: string
  warehouse_name?: string
}

// ===== DOCUMENT LINE ITEMS =====
export interface BaseDocumentItem {
  id: string
  product_id: string
  qty: number
  price: number
  total: number
  order_no: number
  // Joins
  product_name?: string
}


export interface QuoteItem extends BaseDocumentItem {
  quote_id: string
}

export interface SalesDeliveryNoteItem extends BaseDocumentItem {
  delivery_note_id: string
}

export interface SalesInvoiceItem extends BaseDocumentItem {
  invoice_id: string
}

export interface SalesReturnItem extends BaseDocumentItem {
  return_id: string
}

export interface PurchaseOrderItem extends BaseDocumentItem {
  order_id: string
}

export interface PurchaseDeliveryNoteItem extends BaseDocumentItem {
  delivery_note_id: string
}

export interface PurchaseInvoiceItem extends BaseDocumentItem {
  invoice_id: string
}

export interface InvoiceLineItem {
  product_id: string
  qty: number
  price: number
  tax_rate?: number
  order_no?: number
}

export interface PurchaseReturnItem extends BaseDocumentItem {
  return_id: string
}

// ===== PAYMENTS =====
export interface CustomerPayment {
  id: string
  customer_id: string
  invoice_id: string
  amount: number
  method: PaymentMethod
  created_at: string
  // Joins
  customer_name?: string
  invoice_number?: number
}

export interface SupplierPayment {
  id: string
  supplier_id: string
  invoice_id: string
  amount: number
  method: PaymentMethod
  created_at: string
  // Joins
  supplier_name?: string
  invoice_number?: number
}

// ===== AUDIT LOGS =====
export interface AuditLog {
  id: number
  table_name: string
  record_id: string
  operation: "INSERT" | "UPDATE" | "DELETE"
  old_values?: any
  new_values?: any
  changed_by?: string | null
  ip_address?: string | null
  changed_at: string
  // Joins
  changed_by_name?: string
}

// ===== DASHBOARD STATS =====
export interface DashboardStats {
  totalCustomers: number
  totalSuppliers: number
  totalProducts: number
  lowStockProducts: number
  pendingQuotes: number
  unpaidCustomerInvoices: number
  unpaidSupplierInvoices: number
  totalRevenue: number
  totalExpenses: number
}

// ===== API RESPONSE TYPES =====
export interface ApiResponse<T> {
  data?: T
  error?: string
  success: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
