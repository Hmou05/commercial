// ===== ENUMS (Matching PostgreSQL Types) =====
export type PartnerType = "person" | "enterprise" | "association"
export type SalesQuoteStatus = "draft" | "accepted" | "rejected"
export type DeliveryNoteStatus = "draft" | "validated"
export type InvoiceStatus = "draft" | "paid" | "unpaid" | "partial" | "overdue"
export type PurchaseOrderStatus = "draft" | "ordered" | "received"
export type PurchaseDeliveryStatus = "received" | "pending"
export type PurchaseInvoiceStatus = "draft" | "unpaid" | "paid" | "partial" | "overdue"
export type StockMovementType = "in" | "out"
export type StockMovementSource = "sale" | "purchase" | "manual"
export type PaymentMethod = "cash" | "card" | "bank" | "cheque" | "LCN"
export type ChequeStatus = "unclaimed" | "claimed" | "cancelled"
export type PricingType = "fixed" | "percentage"
export type ProductType = "simple" | "composed" | "service"

// ===== BASE TYPES =====
export interface BaseEntity {
  id: number
  created_at: string
  updated_at?: string | null
}


export interface AuditableEntity extends BaseEntity {
  created_by: number
  updated_by?: number | null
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
  id: number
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
  balance: number
  ice?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
}

export interface Supplier extends AuditableEntity {
  name: string
  type: PartnerType
  balance: number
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
  category_id?: number | null
  name: string
  barcode?: string | null
  image_url?: string | null
  image_data?: string | null
  product_type: ProductType
  buy_price_ht: number
  buy_price_ttc: number
  pricing: PricingType
  percentage?: number
  sell_price: number
  tax_id?: number | null
  stock_alert: number
  installation_cost: number
  stock?: number
  // Joins
  category_name?: string
  tax_name?: string
  tax_rate?: number
  total_stock?: number
  components?: ProductComponent[]
}

export interface ProductComponent {
  id: number
  kit_product_id: number
  component_product_id: number
  quantity: number
  // Joins
  component_name?: string
  component_price?: number
  component_buy_price_ht?: number
  component_buy_price_ttc?: number
  component_tax_rate?: number
}

export interface Stock {
  warehouse_id: number
  product_id: number
  qty: number
  // Joins
  product_name?: string
  warehouse_name?: string
}

export interface StockMovement {
  id: number
  warehouse_id: number
  product_id: number
  qty: number
  type: StockMovementType
  source: StockMovementSource
  reference_id?: number | null
  created_at: string
  // Joins
  product_name?: string
  warehouse_name?: string
}

// ===== SALES DOCUMENTS =====
export interface Quote extends AuditableEntity {
  customer_id: number
  quote_number: number
  date: string
  validity_days: number
  notes?: string | null
  total_ht: number
  tva: number
  total_ttc: number
  status: SalesQuoteStatus
  // Joins
  customer_name?: string
}

export interface SalesDeliveryNote extends AuditableEntity {
  customer_id: number
  warehouse_id: number
  delivery_note_number: string
  date: string
  total_ht: number
  tva: number
  total_ttc: number
  notes?: string | null
  status: 'draft' | 'validated' | 'cancelled'
  invoiced?: boolean
  // Joins
  customer_name?: string
  warehouse_name?: string
}

export interface SalesInvoice extends AuditableEntity {
  customer_id: number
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
  customer_name: string
  payment_count: number
  has_dn: boolean
}

export interface SalesReturn extends AuditableEntity {
  return_number: string
  customer_id: number
  warehouse_id: number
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
  order_number: string // Database generated number
  order_id: number // Supplier reference number (user provided)
  supplier_id: number
  date: string
  validity_days: number
  notes?: string | null
  total_ht: number
  total_ttc: number
  status: 'draft' | 'ordered' | 'received'
  // Joins
  supplier_name?: string
}

export interface PurchaseDeliveryNote extends AuditableEntity {
  delivery_number: string
  delivery_note_id: number
  supplier_id: number
  warehouse_id: number
  status: 'draft' | 'validated'
  total_ht: number
  total_ttc: number
  notes?: string | null
  invoiced?: boolean
  // Joins
  supplier_name?: string
  warehouse_name?: string
}

export interface PurchaseInvoice extends AuditableEntity {
  invoice_number: string
  invoice_id: number
  supplier_id: number
  warehouse_id?: number | null
  date?: string | null
  due_date?: string | null
  notes?: string | null
  total_ht: number
  total_ttc: number
  amount_paid: number
  status: PurchaseInvoiceStatus
  // Joins
  supplier_name?: string
}

export interface PurchaseReturn extends AuditableEntity {
  return_number: string
  supplier_id: number
  warehouse_id: number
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
  id: number
  product_id: number
  qty: number
  price: number
  total: number
  order_no: number
  // Joins
  product_name?: string
}


export interface QuoteItem extends BaseDocumentItem {
  quote_id: number
}

export interface SalesDeliveryNoteItem extends BaseDocumentItem {
  delivery_note_id: number
}

export interface SalesInvoiceItem extends BaseDocumentItem {
  invoice_id: number
}

export interface SalesReturnItem extends BaseDocumentItem {
  return_id: number
}

export interface PurchaseOrderItem extends BaseDocumentItem {
  order_id: number
}

export interface PurchaseDeliveryNoteItem extends BaseDocumentItem {
  delivery_note_id: number
}

export interface PurchaseInvoiceItem extends BaseDocumentItem {
  invoice_id: number
}

export interface InvoiceLineItem {
  product_id: number
  qty: number
  price: number
  tax_rate?: number
  order_no?: number
}

export interface PurchaseReturnItem extends BaseDocumentItem {
  return_id: number
}

// ===== PAYMENTS =====
// A payment is spread over one or several invoices via allocations:
// { invoice_id, invoice_number, amount } one entry per covered invoice.
export interface PaymentAllocation {
  invoice_id: number
  invoice_number: number
  amount: number
}

export interface CustomerPayment {
  id: number
  amount: number
  method: PaymentMethod
  notes?: string | null
  cheque_date?: string | null
  claiming_date?: string | null
  cheque_status?: ChequeStatus | null
  created_at: string
  // Joins
  customer_id?: number
  customer_name?: string
  invoice_number?: number
  allocations?: PaymentAllocation[] | null
}

export interface SupplierPayment {
  id: number
  amount: number
  method: PaymentMethod
  notes?: string | null
  cheque_date?: string | null
  claiming_date?: string | null
  cheque_status?: ChequeStatus | null
  created_at: string
  // Joins
  supplier_id?: number
  supplier_name?: string
  invoice_number?: number
  allocations?: PaymentAllocation[] | null
}

// ===== AUDIT LOGS =====
export interface AuditLog {
  id: number
  table_name: string
  record_id: number
  operation: "INSERT" | "UPDATE" | "DELETE"
  old_values?: any
  new_values?: any
  changed_by?: number | null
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
export interface Notification extends BaseEntity {
  user_id: number
  title: string
  message?: string | null
  notification_type?: string | null
  related_entity_type?: string | null
  related_entity_id?: number | null
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  is_read: boolean
}

export interface NotificationPreference extends BaseEntity {
  user_id: number
  notification_type: string
  in_app_enabled: boolean
  desktop_enabled: boolean
  sound_enabled: boolean
  email_enabled?: boolean
  whatsapp_enabled?: boolean
}

export interface ApiResponse<T> {
  data?: T
  error?: string
  success: boolean
}

export interface Task {
  id: number
  title: string
  description?: string | null
  status: string
  priority: string
  position_index?: number
  worker_id?: number | null
  worker_name?: string | null
  assigned_to?: number | null
  assigned_to_name?: string | null
  task_type?: string | null
  due_date?: string | null
  created_at?: string
  updated_at?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}



