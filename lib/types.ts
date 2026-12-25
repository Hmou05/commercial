// ===== ENUMS (Matching PostgreSQL Types) =====
import type { UserRole } from "./user-roles"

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
// All database ids are UUID v4 (primary keys and foreign keys); they surface
// in TypeScript as strings. User-supplied supplier references (order_id,
// invoice_id, delivery_note_id on purchase documents) are TEXT too.
// Polymorphic references (audit_logs.record_id, stock_movements.reference_id,
// notification related ids) are TEXT and hold uuid text going forward.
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
  role: UserRole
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

// ===== PROJECTS =====
export type ProjectStatus = "active" | "completed" | "cancelled"

// A long-running engagement (irrigation network, fit-out…) grouping the sales
// documents created for the same goal. The budget-consumption chain is the
// quote -> delivery note -> invoice -> payments chain, each linked via
// project_id.
export interface CustomerProject extends AuditableEntity {
  customer_id: string
  title: string
  description?: string | null
  status: ProjectStatus
  start_date?: string | null
  due_date?: string | null
  // Joins
  customer_name?: string
  quote_count?: number
  delivery_note_count?: number
  invoice_count?: number
  budget_total?: number
  // Consumption of the budget is delivery-based: delivery notes (BL) are
  // what "reaches" the budget; invoices and payments are billing/cash views.
  delivered_total?: number
  invoiced_total?: number
  paid_total?: number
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
  barcode?: string | null
  image_url?: string | null
  image_data?: string | null
  product_type: ProductType
  buy_price_ht: number
  buy_price_ttc: number
  pricing: PricingType
  percentage?: number
  sell_price: number
  tax_id?: string | null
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
  id: string
  kit_product_id: string
  component_product_id: string
  quantity: number
  // Joins
  component_name?: string
  component_price?: number
  component_buy_price_ht?: number
  component_buy_price_ttc?: number
  component_tax_rate?: number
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
  project_id?: string | null
  // Human name; required for quotes belonging to a project (budget entries).
  title?: string | null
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
  project_title?: string
}

export interface SalesDeliveryNote extends AuditableEntity {
  customer_id: string
  project_id?: string | null
  warehouse_id: string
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
  customer_id: string
  project_id?: string | null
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
  order_number: string // Database generated number
  order_id: string // Supplier reference number (user provided)
  supplier_id: string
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
  delivery_note_id: string // N° BL Fournisseur (user provided)
  supplier_id: string
  warehouse_id: string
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
  invoice_id: string // Supplier invoice reference (user provided)
  supplier_id: string
  warehouse_id?: string | null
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
// A payment is spread over one or several invoices via allocations:
// { invoice_id, invoice_number, amount } one entry per covered invoice.
export interface PaymentAllocation {
  invoice_id: string
  invoice_number: number
  amount: number
}

export interface CustomerPayment {
  id: string
  payment_number?: number | null
  amount: number
  method: PaymentMethod
  notes?: string | null
  cheque_date?: string | null
  claiming_date?: string | null
  cheque_status?: ChequeStatus | null
  created_at: string
  // Joins
  customer_id?: string
  customer_name?: string
  invoice_number?: number
  allocations?: PaymentAllocation[] | null
}

export interface SupplierPayment {
  id: string
  payment_number?: number | null
  amount: number
  method: PaymentMethod
  notes?: string | null
  cheque_date?: string | null
  claiming_date?: string | null
  cheque_status?: ChequeStatus | null
  created_at: string
  // Joins
  supplier_id?: string
  supplier_name?: string
  invoice_number?: number
  allocations?: PaymentAllocation[] | null
}

// ===== AUDIT LOGS =====
export interface AuditLog {
  id: string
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
export interface Notification extends BaseEntity {
  user_id: string
  title: string
  message?: string | null
  notification_type?: string | null
  related_entity_type?: string | null
  related_entity_id?: string | null
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  is_read: boolean
}

export interface NotificationPreference extends BaseEntity {
  user_id: string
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
  id: string
  title: string
  description?: string | null
  status: string
  priority: string
  position_index?: number
  worker_id?: string | null
  worker_name?: string | null
  assigned_to?: string | null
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



