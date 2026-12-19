import { pgTable, unique, serial, varchar, boolean, timestamp, index, foreignKey, numeric, text, integer, check, date, jsonb, primaryKey, pgView, bigint, pgSequence, pgEnum } from "drizzle-orm/pg-core"
import { customType } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// drizzle-kit emits `unknown("col")` for bytea columns, which does not exist;
// replace it with an explicit custom type.
const bytea = customType<{ data: Buffer; notNull: false; default: false }>({
  dataType() {
    return "bytea"
  },
})


export const chequeStatus = pgEnum("cheque_status", ['unclaimed', 'claimed', 'cancelled'])
export const deliveryNoteStatus = pgEnum("delivery_note_status", ['draft', 'validated'])
export const invoiceStatus = pgEnum("invoice_status", ['draft', 'paid', 'unpaid', 'partial', 'overdue'])
export const partnerType = pgEnum("partner_type", ['person', 'enterprise', 'association'])
export const paymentMethod = pgEnum("payment_method", ['cash', 'card', 'bank', 'cheque', 'LCN'])
export const pricingMethod = pgEnum("pricing_method", ['fixed', 'percentage'])
export const productType = pgEnum("product_type", ['simple', 'composed', 'service'])
export const purchaseDeliveryStatus = pgEnum("purchase_delivery_status", ['received', 'pending'])
export const purchaseInvoiceStatus = pgEnum("purchase_invoice_status", ['draft', 'unpaid', 'paid', 'partial', 'overdue'])
export const purchaseOrderStatus = pgEnum("purchase_order_status", ['draft', 'ordered', 'received'])
export const salesQuoteStatus = pgEnum("sales_quote_status", ['draft', 'accepted', 'rejected'])
export const stockMovementSource = pgEnum("stock_movement_source", ['sale', 'purchase', 'manual'])
export const stockMovementType = pgEnum("stock_movement_type", ['in', 'out'])

export const salesQuotesNumberSeq = pgSequence("sales_quotes_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const salesInvoicesNumberSeq = pgSequence("sales_invoices_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const salesDeliveryNotesNumberSeq = pgSequence("sales_delivery_notes_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const salesReturnsNumberSeq = pgSequence("sales_returns_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const purchaseOrderNumberSeq = pgSequence("purchase_order_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const purchaseDeliveryNoteNumberSeq = pgSequence("purchase_delivery_note_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const purchaseInvoiceNumberSeq = pgSequence("purchase_invoice_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })
export const purchaseReturnNumberSeq = pgSequence("purchase_return_number_seq", {  startWith: "1000", increment: "1", minValue: "1", maxValue: "9223372036854775807", cache: "1", cycle: false })

export const appuser = pgTable("appuser", {
	id: serial().primaryKey().notNull(),
	firstName: varchar("first_name", { length: 20 }).notNull(),
	lastName: varchar("last_name", { length: 20 }).notNull(),
	username: varchar({ length: 150 }).notNull(),
	email: varchar({ length: 150 }).notNull(),
	password: varchar({ length: 60 }).notNull(),
	role: varchar({ length: 10 }).notNull(),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	unique("appuser_email_key").on(table.email),
]);

export const customers = pgTable("customers", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 200 }).notNull(),
	type: partnerType(),
	balance: numeric({ precision: 20, scale:  2 }).default('0'),
	ice: numeric({ precision: 15, scale:  0 }),
	phone: varchar({ length: 50 }),
	email: varchar({ length: 150 }),
	address: text(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_customers_name").using("btree", table.name.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "customers_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "customers_updated_by_fkey"
		}),
]);

export const suppliers = pgTable("suppliers", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 200 }).notNull(),
	type: partnerType(),
	balance: numeric({ precision: 20, scale:  2 }).default('0'),
	ice: numeric({ precision: 15, scale:  0 }),
	phone: varchar({ length: 50 }),
	email: varchar({ length: 150 }),
	address: text(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_suppliers_name").using("btree", table.name.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "suppliers_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "suppliers_updated_by_fkey"
		}),
]);

export const categories = pgTable("categories", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 150 }).notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "categories_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "categories_updated_by_fkey"
		}),
]);

export const tax = pgTable("tax", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 50 }).notNull(),
	rate: numeric({ precision: 5, scale:  2 }).notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "tax_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "tax_updated_by_fkey"
		}),
	unique("tax_name_key").on(table.name),
]);

export const products = pgTable("products", {
	id: serial().primaryKey().notNull(),
	categoryId: integer("category_id"),
	name: varchar({ length: 200 }).notNull(),
	imageUrl: text("image_url"),
	// TODO: failed to parse database type 'bytea'
	imageData: bytea("image_data"),
	productType: productType("product_type").default('simple').notNull(),
	buyPriceHt: numeric("buy_price_ht", { precision: 20, scale:  2 }).notNull(),
	taxId: integer("tax_id"),
	buyPriceTtc: numeric("buy_price_ttc", { precision: 20, scale:  2 }).notNull(),
	pricing: pricingMethod().notNull(),
	percentage: numeric({ precision: 5, scale:  2 }).default('-1'),
	sellPrice: numeric("sell_price", { precision: 20, scale:  2 }).notNull(),
	stockAlert: numeric("stock_alert", { precision: 20, scale:  2 }).default('0'),
	installationCost: numeric("installation_cost", { precision: 20, scale:  2 }).default('0'),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_products_category").using("btree", table.categoryId.asc().nullsLast().op("int4_ops")),
	index("idx_products_tax").using("btree", table.taxId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.categoryId],
			foreignColumns: [categories.id],
			name: "products_category_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.taxId],
			foreignColumns: [tax.id],
			name: "products_tax_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "products_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "products_updated_by_fkey"
		}),
	check("products_stock_alert_check", sql`stock_alert >= (0)::numeric`),
]);

export const productComponents = pgTable("product_components", {
	id: serial().primaryKey().notNull(),
	kitProductId: integer("kit_product_id").notNull(),
	componentProductId: integer("component_product_id").notNull(),
	quantity: numeric({ precision: 20, scale:  3 }).default('1').notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_product_components_component").using("btree", table.componentProductId.asc().nullsLast().op("int4_ops")),
	index("idx_product_components_kit").using("btree", table.kitProductId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.kitProductId],
			foreignColumns: [products.id],
			name: "product_components_kit_product_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.componentProductId],
			foreignColumns: [products.id],
			name: "product_components_component_product_id_fkey"
		}).onDelete("cascade"),
	unique("product_components_kit_product_id_component_product_id_key").on(table.kitProductId, table.componentProductId),
	check("product_components_quantity_check", sql`quantity > (0)::numeric`),
]);

export const warehouses = pgTable("warehouses", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 150 }).notNull(),
	location: varchar({ length: 200 }),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "warehouses_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "warehouses_updated_by_fkey"
		}),
]);

export const stockMovements = pgTable("stock_movements", {
	id: serial().primaryKey().notNull(),
	warehouseId: integer("warehouse_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 12, scale:  3 }).notNull(),
	type: stockMovementType().notNull(),
	source: stockMovementSource().notNull(),
	referenceId: integer("reference_id"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_stock_movements_product").using("btree", table.productId.asc().nullsLast().op("int4_ops")),
	index("idx_stock_movements_warehouse").using("btree", table.warehouseId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "stock_movements_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "stock_movements_product_id_fkey"
		}).onDelete("cascade"),
]);

export const quoteItems = pgTable("quote_items", {
	id: serial().primaryKey().notNull(),
	quoteId: integer("quote_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).default('0').notNull(),
	price: numeric({ precision: 20, scale:  2 }).default('0').notNull(),
	total: numeric({ precision: 20, scale:  2 }).notNull(),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.quoteId],
			foreignColumns: [quotes.id],
			name: "quote_items_quote_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "quote_items_product_id_fkey"
		}),
]);

export const quotes = pgTable("quotes", {
	id: serial().primaryKey().notNull(),
	customerId: integer("customer_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	quoteNumber: integer("quote_number"),
	date: date().notNull(),
	validityDays: integer("validity_days").default(30),
	notes: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	tva: integer(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	status: salesQuoteStatus().default('draft').notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_quotes_customer_status").using("btree", table.customerId.asc().nullsLast().op("int4_ops"), table.status.asc().nullsLast().op("enum_ops")),
	index("idx_quotes_number").using("btree", table.quoteNumber.asc().nullsLast().op("int4_ops")),
	index("idx_quotes_status").using("btree", table.status.asc().nullsLast().op("enum_ops")),
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "quotes_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.tva],
			foreignColumns: [tax.id],
			name: "quotes_tva_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "quotes_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "quotes_updated_by_fkey"
		}),
	unique("quotes_quote_number_key").on(table.quoteNumber),
]);

export const salesDeliveryNotes = pgTable("sales_delivery_notes", {
	id: serial().primaryKey().notNull(),
	customerId: integer("customer_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	warehouseId: integer("warehouse_id"),
	deliveryNoteNumber: integer("delivery_note_number"),
	date: date().notNull(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	tva: numeric({ precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	notes: text(),
	status: deliveryNoteStatus().default('draft').notNull(),
	invoiced: boolean().default(false),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_sales_delivery_notes_customer_status").using("btree", table.customerId.asc().nullsLast().op("int4_ops"), table.status.asc().nullsLast().op("int4_ops")),
	index("idx_sales_delivery_notes_number").using("btree", table.deliveryNoteNumber.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "sales_delivery_notes_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "sales_delivery_notes_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "sales_delivery_notes_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "sales_delivery_notes_updated_by_fkey"
		}),
	unique("sales_delivery_notes_delivery_note_number_key").on(table.deliveryNoteNumber),
]);

export const salesDeliveryNoteItems = pgTable("sales_delivery_note_items", {
	id: serial().primaryKey().notNull(),
	deliveryNoteId: integer("delivery_note_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }),
	total: numeric({ precision: 20, scale:  2 }),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.deliveryNoteId],
			foreignColumns: [salesDeliveryNotes.id],
			name: "sales_delivery_note_items_delivery_note_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "sales_delivery_note_items_product_id_fkey"
		}),
]);

export const salesInvoiceItems = pgTable("sales_invoice_items", {
	id: serial().primaryKey().notNull(),
	invoiceId: integer("invoice_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }).notNull(),
	total: numeric({ precision: 20, scale:  2 }).notNull(),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	index("idx_sales_invoice_items_invoice").using("btree", table.invoiceId.asc().nullsLast().op("int4_ops")),
	index("idx_sales_invoice_items_product").using("btree", table.productId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [salesInvoices.id],
			name: "sales_invoice_items_invoice_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "sales_invoice_items_product_id_fkey"
		}),
]);

export const salesInvoices = pgTable("sales_invoices", {
	id: serial().primaryKey().notNull(),
	warehouseId: integer("warehouse_id"),
	customerId: integer("customer_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	invoiceNumber: integer("invoice_number"),
	date: date().notNull(),
	dueDate: date("due_date"),
	notes: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	totalTva: numeric("total_tva", { precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	amountPaid: numeric("amount_paid", { precision: 20, scale:  2 }).default('0'),
	status: invoiceStatus().default('unpaid').notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_sales_invoices_customer").using("btree", table.customerId.asc().nullsLast().op("int4_ops")),
	index("idx_sales_invoices_customer_status").using("btree", table.customerId.asc().nullsLast().op("enum_ops"), table.status.asc().nullsLast().op("int4_ops")),
	index("idx_sales_invoices_due_date").using("btree", table.dueDate.asc().nullsLast().op("date_ops")),
	index("idx_sales_invoices_number").using("btree", table.invoiceNumber.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "sales_invoices_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "sales_invoices_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "sales_invoices_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "sales_invoices_updated_by_fkey"
		}),
	unique("sales_invoices_invoice_number_key").on(table.invoiceNumber),
]);

export const salesReturnItems = pgTable("sales_return_items", {
	id: serial().primaryKey().notNull(),
	returnId: integer("return_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }).notNull(),
	total: numeric({ precision: 20, scale:  2 }).notNull(),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.returnId],
			foreignColumns: [salesReturns.id],
			name: "sales_return_items_return_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "sales_return_items_product_id_fkey"
		}),
]);

export const purchaseOrderItems = pgTable("purchase_order_items", {
	id: serial().primaryKey().notNull(),
	orderId: integer("order_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }).notNull(),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [purchaseOrders.id],
			name: "purchase_order_items_order_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "purchase_order_items_product_id_fkey"
		}),
]);

export const purchaseDeliveryNoteItems = pgTable("purchase_delivery_note_items", {
	id: serial().primaryKey().notNull(),
	deliveryNoteId: integer("delivery_note_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }),
	total: numeric({ precision: 20, scale:  2 }),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	index("idx_purchase_delivery_note_items_product").using("btree", table.productId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.deliveryNoteId],
			foreignColumns: [purchaseDeliveryNotes.id],
			name: "purchase_delivery_note_items_delivery_note_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "purchase_delivery_note_items_product_id_fkey"
		}),
]);

export const purchaseInvoiceItems = pgTable("purchase_invoice_items", {
	id: serial().primaryKey().notNull(),
	invoiceId: integer("invoice_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }).notNull(),
	total: numeric({ precision: 20, scale:  2 }).notNull(),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [purchaseInvoices.id],
			name: "purchase_invoice_items_invoice_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "purchase_invoice_items_product_id_fkey"
		}),
]);

export const purchaseReturnItems = pgTable("purchase_return_items", {
	id: serial().primaryKey().notNull(),
	returnId: integer("return_id"),
	productId: integer("product_id"),
	qty: numeric({ precision: 20, scale:  3 }).notNull(),
	price: numeric({ precision: 20, scale:  2 }).notNull(),
	total: numeric({ precision: 20, scale:  2 }).notNull(),
	orderNo: integer("order_no").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.returnId],
			foreignColumns: [purchaseReturns.id],
			name: "purchase_return_items_return_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "purchase_return_items_product_id_fkey"
		}),
]);

export const purchaseDeliveryNotes = pgTable("purchase_delivery_notes", {
	id: serial().primaryKey().notNull(),
	supplierId: integer("supplier_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	warehouseId: integer("warehouse_id"),
	deliveryNoteId: text("delivery_note_id").notNull(),
	deliveryNoteNumber: integer("delivery_note_number"),
	date: date().notNull(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	notes: text(),
	status: purchaseDeliveryStatus().default('pending').notNull(),
	invoiced: boolean().default(false),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_purchase_delivery_notes_number").using("btree", table.deliveryNoteNumber.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.supplierId],
			foreignColumns: [suppliers.id],
			name: "purchase_delivery_notes_supplier_id_fkey"
		}),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "purchase_delivery_notes_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "purchase_delivery_notes_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "purchase_delivery_notes_updated_by_fkey"
		}),
	unique("purchase_delivery_notes_delivery_note_number_key").on(table.deliveryNoteNumber),
]);

export const customerProductPrices = pgTable("customer_product_prices", {
	id: serial().primaryKey().notNull(),
	customerId: integer("customer_id").notNull(),
	productId: integer("product_id").notNull(),
	price: numeric({ precision: 20, scale:  2 }).notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "customer_product_prices_customer_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "customer_product_prices_product_id_fkey"
		}).onDelete("cascade"),
	unique("customer_product_prices_customer_id_product_id_key").on(table.customerId, table.productId),
]);

export const paymentMethods = pgTable("payment_methods", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 100 }).notNull(),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	unique("payment_methods_name_key").on(table.name),
]);

export const supplierPayments = pgTable("supplier_payments", {
	id: serial().primaryKey().notNull(),
	amount: numeric({ precision: 20, scale:  2 }).notNull(),
	method: paymentMethod().notNull(),
	notes: text(),
	chequeDate: date("cheque_date"),
	claimingDate: date("claiming_date"),
	chequeStatus: chequeStatus("cheque_status").default('unclaimed'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "supplier_payments_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "supplier_payments_updated_by_fkey"
		}),
]);

export const workers = pgTable("workers", {
	id: serial().primaryKey().notNull(),
	firstName: varchar("first_name", { length: 100 }).notNull(),
	lastName: varchar("last_name", { length: 100 }).notNull(),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 20 }),
	role: varchar({ length: 100 }),
	salary: numeric({ precision: 15, scale:  2 }).default('0'),
	status: varchar({ length: 50 }).default('active'),
	hireDate: date("hire_date"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	unique("workers_email_key").on(table.email),
]);

export const tasks = pgTable("tasks", {
	id: serial().primaryKey().notNull(),
	title: varchar({ length: 255 }).notNull(),
	description: text(),
	status: varchar({ length: 50 }).default('todo'),
	priority: varchar({ length: 50 }).default('medium'),
	positionIndex: integer("position_index").default(0),
	workerId: integer("worker_id"),
	createdBy: integer("created_by"),
	dueDate: date("due_date"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
			columns: [table.workerId],
			foreignColumns: [workers.id],
			name: "tasks_worker_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "tasks_created_by_fkey"
		}),
]);

export const budgets = pgTable("budgets", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	year: integer().notNull(),
	totalAmount: numeric("total_amount", { precision: 15, scale:  2 }).default('0').notNull(),
	spentAmount: numeric("spent_amount", { precision: 15, scale:  2 }).default('0').notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	index("idx_budgets_year").using("btree", table.year.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "budgets_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "budgets_updated_by_fkey"
		}),
]);

export const notification = pgTable("notification", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id"),
	title: varchar({ length: 255 }).notNull(),
	message: text(),
	notificationType: varchar("notification_type", { length: 50 }),
	relatedEntityType: varchar("related_entity_type", { length: 50 }),
	relatedEntityId: integer("related_entity_id"),
	priority: varchar({ length: 20 }).default('LOW'),
	isRead: boolean("is_read").default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [appuser.id],
			name: "notification_user_id_fkey"
		}).onDelete("cascade"),
]);

export const expenses = pgTable("expenses", {
	id: serial().primaryKey().notNull(),
	budgetId: integer("budget_id"),
	type: varchar({ length: 20 }).default('one-time'),
	amount: numeric({ precision: 20, scale:  2 }).default('0').notNull(),
	date: date().default(sql`CURRENT_DATE`).notNull(),
	description: text(),
	paymentMethod: paymentMethod("payment_method").default('cash'),
	referenceNumber: varchar("reference_number", { length: 100 }),
	createdBy: integer("created_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_expenses_budget").using("btree", table.budgetId.asc().nullsLast().op("int4_ops")),
	index("idx_expenses_date").using("btree", table.date.asc().nullsLast().op("date_ops")),
	foreignKey({
			columns: [table.budgetId],
			foreignColumns: [budgets.id],
			name: "expenses_budget_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "expenses_created_by_fkey"
		}),
	check("expenses_type_check", sql`(type)::text = ANY ((ARRAY['one-time'::character varying, 'monthly'::character varying])::text[])`),
]);

export const auditLogs = pgTable("audit_logs", {
	id: serial().primaryKey().notNull(),
	tableName: text("table_name"),
	recordId: integer("record_id"),
	operation: text(),
	oldValues: jsonb("old_values"),
	newValues: jsonb("new_values"),
	changedBy: integer("changed_by"),
	ipAddress: varchar("ip_address", { length: 45 }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_audit_logs_created_at").using("btree", table.createdAt.desc().nullsFirst().op("timestamp_ops")),
	index("idx_audit_logs_table_record").using("btree", table.tableName.asc().nullsLast().op("int4_ops"), table.recordId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.changedBy],
			foreignColumns: [appuser.id],
			name: "audit_logs_changed_by_fkey"
		}),
]);

export const documentRelationships = pgTable("document_relationships", {
	id: serial().primaryKey().notNull(),
	parentDocumentType: varchar("parent_document_type", { length: 50 }).notNull(),
	parentDocumentId: integer("parent_document_id").notNull(),
	childDocumentType: varchar("child_document_type", { length: 50 }).notNull(),
	childDocumentId: integer("child_document_id").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_doc_rel_child").using("btree", table.childDocumentId.asc().nullsLast().op("int4_ops")),
	index("idx_doc_rel_child_composite").using("btree", table.childDocumentType.asc().nullsLast().op("int4_ops"), table.childDocumentId.asc().nullsLast().op("text_ops")),
	index("idx_doc_rel_parent").using("btree", table.parentDocumentId.asc().nullsLast().op("int4_ops")),
	index("idx_doc_rel_parent_composite").using("btree", table.parentDocumentType.asc().nullsLast().op("int4_ops"), table.parentDocumentId.asc().nullsLast().op("text_ops")),
]);

export const documentTemplates = pgTable("document_templates", {
	id: serial().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	documentType: varchar("document_type", { length: 50 }).notNull(),
	contentHtml: text("content_html"),
	isDefault: boolean("is_default").default(false),
	createdBy: integer("created_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "document_templates_created_by_fkey"
		}),
]);

export const notificationPreference = pgTable("notification_preference", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id"),
	notificationType: varchar("notification_type", { length: 50 }).notNull(),
	inAppEnabled: boolean("in_app_enabled").default(true),
	desktopEnabled: boolean("desktop_enabled").default(false),
	soundEnabled: boolean("sound_enabled").default(false),
	emailEnabled: boolean("email_enabled").default(false),
	whatsappEnabled: boolean("whatsapp_enabled").default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [appuser.id],
			name: "notification_preference_user_id_fkey"
		}).onDelete("cascade"),
	unique("notification_preference_user_id_notification_type_key").on(table.userId, table.notificationType),
]);

export const scheduledNotifications = pgTable("scheduled_notifications", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id"),
	title: varchar({ length: 255 }).notNull(),
	message: text(),
	notificationType: varchar("notification_type", { length: 50 }),
	relatedEntityType: varchar("related_entity_type", { length: 50 }),
	relatedEntityId: integer("related_entity_id"),
	priority: varchar({ length: 20 }).default('LOW'),
	scheduledFor: timestamp("scheduled_for", { mode: 'string' }).notNull(),
	status: varchar({ length: 20 }).default('PENDING'),
	errorMessage: text("error_message"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [appuser.id],
			name: "scheduled_notifications_user_id_fkey"
		}).onDelete("cascade"),
]);

export const settings = pgTable("settings", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id"),
	category: varchar({ length: 50 }).notNull(),
	settings: jsonb().default({}).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [appuser.id],
			name: "settings_user_id_fkey"
		}).onDelete("cascade"),
	unique("settings_user_id_category_key").on(table.userId, table.category),
]);

export const salesReturns = pgTable("sales_returns", {
	id: serial().primaryKey().notNull(),
	returnNumber: integer("return_number"),
	returnDate: timestamp("return_date", { mode: 'string' }).defaultNow(),
	customerId: integer("customer_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	warehouseId: integer("warehouse_id"),
	reason: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	totalTva: numeric("total_tva", { precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	status: deliveryNoteStatus().default('draft').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "sales_returns_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "sales_returns_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "sales_returns_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "sales_returns_updated_by_fkey"
		}),
	unique("sales_returns_return_number_key").on(table.returnNumber),
]);

export const purchaseOrders = pgTable("purchase_orders", {
	id: serial().primaryKey().notNull(),
	supplierId: integer("supplier_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	orderId: text("order_id").notNull(),
	orderNumber: integer("order_number"),
	date: date().notNull(),
	validityDays: integer("validity_days").default(30),
	notes: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	status: purchaseOrderStatus().default('draft').notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_purchase_orders_number").using("btree", table.orderNumber.asc().nullsLast().op("int4_ops")),
	index("idx_purchase_orders_supplier_status").using("btree", table.supplierId.asc().nullsLast().op("int4_ops"), table.status.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.supplierId],
			foreignColumns: [suppliers.id],
			name: "purchase_orders_supplier_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "purchase_orders_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "purchase_orders_updated_by_fkey"
		}),
	unique("purchase_orders_order_number_key").on(table.orderNumber),
]);

export const purchaseInvoices = pgTable("purchase_invoices", {
	id: serial().primaryKey().notNull(),
	warehouseId: integer("warehouse_id"),
	supplierId: integer("supplier_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	invoiceId: text("invoice_id").notNull(),
	invoiceNumber: integer("invoice_number"),
	date: date().notNull(),
	dueDate: date("due_date"),
	notes: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	amountPaid: numeric("amount_paid", { precision: 20, scale:  2 }).default('0'),
	status: purchaseInvoiceStatus().default('unpaid').notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_purchase_invoices_number").using("btree", table.invoiceNumber.asc().nullsLast().op("int4_ops")),
	index("idx_purchase_invoices_supplier").using("btree", table.supplierId.asc().nullsLast().op("int4_ops")),
	index("idx_purchase_invoices_supplier_status").using("btree", table.supplierId.asc().nullsLast().op("int4_ops"), table.status.asc().nullsLast().op("enum_ops")),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "purchase_invoices_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.supplierId],
			foreignColumns: [suppliers.id],
			name: "purchase_invoices_supplier_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "purchase_invoices_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "purchase_invoices_updated_by_fkey"
		}),
	unique("purchase_invoices_invoice_number_key").on(table.invoiceNumber),
]);

export const purchaseReturns = pgTable("purchase_returns", {
	id: serial().primaryKey().notNull(),
	returnNumber: integer("return_number"),
	returnDate: timestamp("return_date", { mode: 'string' }).defaultNow(),
	supplierId: integer("supplier_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	warehouseId: integer("warehouse_id"),
	status: deliveryNoteStatus().default('draft').notNull(),
	reason: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }).notNull(),
	totalTva: numeric("total_tva", { precision: 20, scale:  2 }).notNull(),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }).notNull(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.supplierId],
			foreignColumns: [suppliers.id],
			name: "purchase_returns_supplier_id_fkey"
		}),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "purchase_returns_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "purchase_returns_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "purchase_returns_updated_by_fkey"
		}),
	unique("purchase_returns_return_number_key").on(table.returnNumber),
]);

export const customerPayments = pgTable("customer_payments", {
	id: serial().primaryKey().notNull(),
	amount: numeric({ precision: 20, scale:  2 }).notNull(),
	method: paymentMethod().notNull(),
	notes: text(),
	chequeDate: date("cheque_date"),
	claimingDate: date("claiming_date"),
	chequeStatus: chequeStatus("cheque_status").default('unclaimed'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [appuser.id],
			name: "customer_payments_created_by_fkey"
		}),
	foreignKey({
			columns: [table.updatedBy],
			foreignColumns: [appuser.id],
			name: "customer_payments_updated_by_fkey"
		}),
]);

export const supplierPaymentAllocations = pgTable("supplier_payment_allocations", {
	id: serial().primaryKey().notNull(),
	paymentId: integer("payment_id").notNull(),
	invoiceId: integer("invoice_id").notNull(),
	amount: numeric({ precision: 20, scale:  2 }).notNull(),
}, (table) => [
	index("idx_spa_invoice").using("btree", table.invoiceId.asc().nullsLast().op("int4_ops")),
	index("idx_spa_payment").using("btree", table.paymentId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.paymentId],
			foreignColumns: [supplierPayments.id],
			name: "supplier_payment_allocations_payment_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [purchaseInvoices.id],
			name: "supplier_payment_allocations_invoice_id_fkey"
		}),
	unique("supplier_payment_allocations_payment_id_invoice_id_key").on(table.paymentId, table.invoiceId),
	check("supplier_payment_allocations_amount_check", sql`amount > (0)::numeric`),
]);

export const customerPaymentAllocations = pgTable("customer_payment_allocations", {
	id: serial().primaryKey().notNull(),
	paymentId: integer("payment_id").notNull(),
	invoiceId: integer("invoice_id").notNull(),
	amount: numeric({ precision: 20, scale:  2 }).notNull(),
}, (table) => [
	index("idx_cpa_invoice").using("btree", table.invoiceId.asc().nullsLast().op("int4_ops")),
	index("idx_cpa_payment").using("btree", table.paymentId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.paymentId],
			foreignColumns: [customerPayments.id],
			name: "customer_payment_allocations_payment_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [salesInvoices.id],
			name: "customer_payment_allocations_invoice_id_fkey"
		}),
	unique("customer_payment_allocations_payment_id_invoice_id_key").on(table.paymentId, table.invoiceId),
	check("customer_payment_allocations_amount_check", sql`amount > (0)::numeric`),
]);

export const stock = pgTable("stock", {
	warehouseId: integer("warehouse_id").notNull(),
	productId: integer("product_id").notNull(),
	qty: numeric({ precision: 20, scale:  3 }).default('0').notNull(),
}, (table) => [
	index("idx_stock_product").using("btree", table.productId.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.warehouseId],
			foreignColumns: [warehouses.id],
			name: "stock_warehouse_id_fkey"
		}),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [products.id],
			name: "stock_product_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.warehouseId, table.productId], name: "stock_pkey"}),
]);
export const vProducts = pgView("v_products", {	id: integer(),
	categoryId: integer("category_id"),
	name: varchar({ length: 200 }),
	imageUrl: text("image_url"),
	// TODO: failed to parse database type 'bytea'
	imageData: bytea("image_data"),
	productType: productType("product_type"),
	buyPriceHt: numeric("buy_price_ht", { precision: 20, scale:  2 }),
	taxId: integer("tax_id"),
	buyPriceTtc: numeric("buy_price_ttc", { precision: 20, scale:  2 }),
	pricing: pricingMethod(),
	percentage: numeric({ precision: 5, scale:  2 }),
	sellPrice: numeric("sell_price", { precision: 20, scale:  2 }),
	stockAlert: numeric("stock_alert", { precision: 20, scale:  2 }),
	installationCost: numeric("installation_cost", { precision: 20, scale:  2 }),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }),
	categoryName: varchar("category_name", { length: 150 }),
	taxRate: numeric("tax_rate", { precision: 5, scale:  2 }),
	totalStock: numeric("total_stock"),
}).as(sql`SELECT p.id, p.category_id, p.name, p.image_url, p.image_data, p.product_type, p.buy_price_ht, p.tax_id, p.buy_price_ttc, p.pricing, p.percentage, p.sell_price, p.stock_alert, p.installation_cost, p.created_by, p.updated_by, p.created_at, p.updated_at, c.name AS category_name, t.rate AS tax_rate, ( SELECT COALESCE(sum(stock.qty), 0::numeric) AS "coalesce" FROM stock WHERE stock.product_id = p.id) AS total_stock FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN tax t ON p.tax_id = t.id`);

export const vStockDetails = pgView("v_stock_details", {	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }),
	productId: integer("product_id"),
	productName: varchar("product_name", { length: 200 }),
	warehouseId: integer("warehouse_id"),
	warehouseName: varchar("warehouse_name", { length: 150 }),
	qty: numeric({ precision: 20, scale:  3 }),
	stockAlert: numeric("stock_alert", { precision: 20, scale:  2 }),
	status: text(),
}).as(sql`SELECT row_number() OVER (ORDER BY w.name, p.name) AS id, s.product_id, p.name AS product_name, s.warehouse_id, w.name AS warehouse_name, s.qty, p.stock_alert, CASE WHEN s.qty = 0::numeric THEN 'OUT_OF_STOCK'::text WHEN s.qty <= p.stock_alert THEN 'LOW_STOCK'::text ELSE 'IN_STOCK'::text END AS status FROM stock s JOIN products p ON s.product_id = p.id JOIN warehouses w ON s.warehouse_id = w.id`);

export const vSalesInvoicesDetailed = pgView("v_sales_invoices_detailed", {	id: integer(),
	warehouseId: integer("warehouse_id"),
	customerId: integer("customer_id"),
	partnerName: varchar("partner_name", { length: 200 }),
	partnerAddress: text("partner_address"),
	invoiceNumber: integer("invoice_number"),
	date: date(),
	dueDate: date("due_date"),
	notes: text(),
	totalHt: numeric("total_ht", { precision: 20, scale:  2 }),
	totalTva: numeric("total_tva", { precision: 20, scale:  2 }),
	totalTtc: numeric("total_ttc", { precision: 20, scale:  2 }),
	amountPaid: numeric("amount_paid", { precision: 20, scale:  2 }),
	status: invoiceStatus(),
	createdBy: integer("created_by"),
	updatedBy: integer("updated_by"),
	createdAt: timestamp("created_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }),
	customerName: varchar("customer_name", { length: 200 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	paymentCount: bigint("payment_count", { mode: "number" }),
	hasDn: boolean("has_dn"),
}).as(sql`SELECT i.id, i.warehouse_id, i.customer_id, i.partner_name, i.partner_address, i.invoice_number, i.date, i.due_date, i.notes, i.total_ht, i.total_tva, i.total_ttc, i.amount_paid, i.status, i.created_by, i.updated_by, i.created_at, i.updated_at, c.name AS customer_name, ( SELECT count(*) AS count FROM customer_payment_allocations a WHERE a.invoice_id = i.id) AS payment_count, (EXISTS ( SELECT 1 FROM document_relationships WHERE document_relationships.child_document_id = i.id AND document_relationships.child_document_type::text = 'sales_invoices'::text AND document_relationships.parent_document_type::text = 'sales_delivery_notes'::text)) AS has_dn FROM sales_invoices i LEFT JOIN customers c ON i.customer_id = c.id`);