import { relations } from "drizzle-orm/relations";
import { customers, customerProjects, appuser, suppliers, categories, tax, products, productComponents, warehouses, quotes, quoteItems, salesDeliveryNotes, salesDeliveryNoteItems, salesInvoices, salesInvoiceItems, salesReturns, salesReturnItems, purchaseOrders, purchaseOrderItems, purchaseDeliveryNotes, purchaseDeliveryNoteItems, purchaseInvoices, purchaseInvoiceItems, purchaseReturns, purchaseReturnItems, customerPayments, customerProductPrices, supplierPayments, workers, tasks, budgets, expenses, documentTemplates, notificationPreference, settings, customerPaymentAllocations, supplierPaymentAllocations, auditLogs, stockMovements, notification, scheduledNotifications, stock } from "./schema";

export const customerProjectsRelations = relations(customerProjects, ({one, many}) => ({
	customer: one(customers, {
		fields: [customerProjects.customerId],
		references: [customers.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [customerProjects.createdBy],
		references: [appuser.id],
		relationName: "customerProjects_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [customerProjects.updatedBy],
		references: [appuser.id],
		relationName: "customerProjects_updatedBy_appuser_id"
	}),
	quotes: many(quotes),
	salesDeliveryNotes: many(salesDeliveryNotes),
	salesInvoices: many(salesInvoices),
}));

export const customersRelations = relations(customers, ({one, many}) => ({
	customerProjects: many(customerProjects),
	appuser_createdBy: one(appuser, {
		fields: [customers.createdBy],
		references: [appuser.id],
		relationName: "customers_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [customers.updatedBy],
		references: [appuser.id],
		relationName: "customers_updatedBy_appuser_id"
	}),
	quotes: many(quotes),
	salesDeliveryNotes: many(salesDeliveryNotes),
	salesInvoices: many(salesInvoices),
	salesReturns: many(salesReturns),
	customerProductPrices: many(customerProductPrices),
}));

export const appuserRelations = relations(appuser, ({many}) => ({
	customerProjects_createdBy: many(customerProjects, {
		relationName: "customerProjects_createdBy_appuser_id"
	}),
	customerProjects_updatedBy: many(customerProjects, {
		relationName: "customerProjects_updatedBy_appuser_id"
	}),
	customers_createdBy: many(customers, {
		relationName: "customers_createdBy_appuser_id"
	}),
	customers_updatedBy: many(customers, {
		relationName: "customers_updatedBy_appuser_id"
	}),
	suppliers_createdBy: many(suppliers, {
		relationName: "suppliers_createdBy_appuser_id"
	}),
	suppliers_updatedBy: many(suppliers, {
		relationName: "suppliers_updatedBy_appuser_id"
	}),
	categories_createdBy: many(categories, {
		relationName: "categories_createdBy_appuser_id"
	}),
	categories_updatedBy: many(categories, {
		relationName: "categories_updatedBy_appuser_id"
	}),
	taxes_createdBy: many(tax, {
		relationName: "tax_createdBy_appuser_id"
	}),
	taxes_updatedBy: many(tax, {
		relationName: "tax_updatedBy_appuser_id"
	}),
	products_createdBy: many(products, {
		relationName: "products_createdBy_appuser_id"
	}),
	products_updatedBy: many(products, {
		relationName: "products_updatedBy_appuser_id"
	}),
	warehouses_createdBy: many(warehouses, {
		relationName: "warehouses_createdBy_appuser_id"
	}),
	warehouses_updatedBy: many(warehouses, {
		relationName: "warehouses_updatedBy_appuser_id"
	}),
	quotes_createdBy: many(quotes, {
		relationName: "quotes_createdBy_appuser_id"
	}),
	quotes_updatedBy: many(quotes, {
		relationName: "quotes_updatedBy_appuser_id"
	}),
	salesDeliveryNotes_createdBy: many(salesDeliveryNotes, {
		relationName: "salesDeliveryNotes_createdBy_appuser_id"
	}),
	salesDeliveryNotes_updatedBy: many(salesDeliveryNotes, {
		relationName: "salesDeliveryNotes_updatedBy_appuser_id"
	}),
	salesInvoices_createdBy: many(salesInvoices, {
		relationName: "salesInvoices_createdBy_appuser_id"
	}),
	salesInvoices_updatedBy: many(salesInvoices, {
		relationName: "salesInvoices_updatedBy_appuser_id"
	}),
	salesReturns_createdBy: many(salesReturns, {
		relationName: "salesReturns_createdBy_appuser_id"
	}),
	salesReturns_updatedBy: many(salesReturns, {
		relationName: "salesReturns_updatedBy_appuser_id"
	}),
	purchaseOrders_createdBy: many(purchaseOrders, {
		relationName: "purchaseOrders_createdBy_appuser_id"
	}),
	purchaseOrders_updatedBy: many(purchaseOrders, {
		relationName: "purchaseOrders_updatedBy_appuser_id"
	}),
	purchaseDeliveryNotes_createdBy: many(purchaseDeliveryNotes, {
		relationName: "purchaseDeliveryNotes_createdBy_appuser_id"
	}),
	purchaseDeliveryNotes_updatedBy: many(purchaseDeliveryNotes, {
		relationName: "purchaseDeliveryNotes_updatedBy_appuser_id"
	}),
	purchaseInvoices_createdBy: many(purchaseInvoices, {
		relationName: "purchaseInvoices_createdBy_appuser_id"
	}),
	purchaseInvoices_updatedBy: many(purchaseInvoices, {
		relationName: "purchaseInvoices_updatedBy_appuser_id"
	}),
	purchaseReturns_createdBy: many(purchaseReturns, {
		relationName: "purchaseReturns_createdBy_appuser_id"
	}),
	purchaseReturns_updatedBy: many(purchaseReturns, {
		relationName: "purchaseReturns_updatedBy_appuser_id"
	}),
	customerPayments_createdBy: many(customerPayments, {
		relationName: "customerPayments_createdBy_appuser_id"
	}),
	customerPayments_updatedBy: many(customerPayments, {
		relationName: "customerPayments_updatedBy_appuser_id"
	}),
	supplierPayments_createdBy: many(supplierPayments, {
		relationName: "supplierPayments_createdBy_appuser_id"
	}),
	supplierPayments_updatedBy: many(supplierPayments, {
		relationName: "supplierPayments_updatedBy_appuser_id"
	}),
	tasks: many(tasks),
	budgets_createdBy: many(budgets, {
		relationName: "budgets_createdBy_appuser_id"
	}),
	budgets_updatedBy: many(budgets, {
		relationName: "budgets_updatedBy_appuser_id"
	}),
	expenses: many(expenses),
	documentTemplates: many(documentTemplates),
	notificationPreferences: many(notificationPreference),
	settings: many(settings),
	auditLogs: many(auditLogs),
	notifications: many(notification),
	scheduledNotifications: many(scheduledNotifications),
}));

export const suppliersRelations = relations(suppliers, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [suppliers.createdBy],
		references: [appuser.id],
		relationName: "suppliers_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [suppliers.updatedBy],
		references: [appuser.id],
		relationName: "suppliers_updatedBy_appuser_id"
	}),
	purchaseOrders: many(purchaseOrders),
	purchaseDeliveryNotes: many(purchaseDeliveryNotes),
	purchaseInvoices: many(purchaseInvoices),
	purchaseReturns: many(purchaseReturns),
}));

export const categoriesRelations = relations(categories, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [categories.createdBy],
		references: [appuser.id],
		relationName: "categories_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [categories.updatedBy],
		references: [appuser.id],
		relationName: "categories_updatedBy_appuser_id"
	}),
	products: many(products),
}));

export const taxRelations = relations(tax, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [tax.createdBy],
		references: [appuser.id],
		relationName: "tax_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [tax.updatedBy],
		references: [appuser.id],
		relationName: "tax_updatedBy_appuser_id"
	}),
	products: many(products),
	quotes: many(quotes),
}));

export const productsRelations = relations(products, ({one, many}) => ({
	category: one(categories, {
		fields: [products.categoryId],
		references: [categories.id]
	}),
	tax: one(tax, {
		fields: [products.taxId],
		references: [tax.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [products.createdBy],
		references: [appuser.id],
		relationName: "products_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [products.updatedBy],
		references: [appuser.id],
		relationName: "products_updatedBy_appuser_id"
	}),
	productComponents_kitProductId: many(productComponents, {
		relationName: "productComponents_kitProductId_products_id"
	}),
	productComponents_componentProductId: many(productComponents, {
		relationName: "productComponents_componentProductId_products_id"
	}),
	quoteItems: many(quoteItems),
	salesDeliveryNoteItems: many(salesDeliveryNoteItems),
	salesInvoiceItems: many(salesInvoiceItems),
	salesReturnItems: many(salesReturnItems),
	purchaseOrderItems: many(purchaseOrderItems),
	purchaseDeliveryNoteItems: many(purchaseDeliveryNoteItems),
	purchaseInvoiceItems: many(purchaseInvoiceItems),
	purchaseReturnItems: many(purchaseReturnItems),
	customerProductPrices: many(customerProductPrices),
	stockMovements: many(stockMovements),
	stocks: many(stock),
}));

export const productComponentsRelations = relations(productComponents, ({one}) => ({
	product_kitProductId: one(products, {
		fields: [productComponents.kitProductId],
		references: [products.id],
		relationName: "productComponents_kitProductId_products_id"
	}),
	product_componentProductId: one(products, {
		fields: [productComponents.componentProductId],
		references: [products.id],
		relationName: "productComponents_componentProductId_products_id"
	}),
}));

export const warehousesRelations = relations(warehouses, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [warehouses.createdBy],
		references: [appuser.id],
		relationName: "warehouses_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [warehouses.updatedBy],
		references: [appuser.id],
		relationName: "warehouses_updatedBy_appuser_id"
	}),
	salesDeliveryNotes: many(salesDeliveryNotes),
	salesInvoices: many(salesInvoices),
	salesReturns: many(salesReturns),
	purchaseDeliveryNotes: many(purchaseDeliveryNotes),
	purchaseInvoices: many(purchaseInvoices),
	purchaseReturns: many(purchaseReturns),
	stockMovements: many(stockMovements),
	stocks: many(stock),
}));

export const quotesRelations = relations(quotes, ({one, many}) => ({
	customerProject: one(customerProjects, {
		fields: [quotes.projectId],
		references: [customerProjects.id]
	}),
	customer: one(customers, {
		fields: [quotes.customerId],
		references: [customers.id]
	}),
	tax: one(tax, {
		fields: [quotes.tva],
		references: [tax.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [quotes.createdBy],
		references: [appuser.id],
		relationName: "quotes_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [quotes.updatedBy],
		references: [appuser.id],
		relationName: "quotes_updatedBy_appuser_id"
	}),
	quoteItems: many(quoteItems),
}));

export const quoteItemsRelations = relations(quoteItems, ({one}) => ({
	quote: one(quotes, {
		fields: [quoteItems.quoteId],
		references: [quotes.id]
	}),
	product: one(products, {
		fields: [quoteItems.productId],
		references: [products.id]
	}),
}));

export const salesDeliveryNotesRelations = relations(salesDeliveryNotes, ({one, many}) => ({
	customerProject: one(customerProjects, {
		fields: [salesDeliveryNotes.projectId],
		references: [customerProjects.id]
	}),
	customer: one(customers, {
		fields: [salesDeliveryNotes.customerId],
		references: [customers.id]
	}),
	warehouse: one(warehouses, {
		fields: [salesDeliveryNotes.warehouseId],
		references: [warehouses.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [salesDeliveryNotes.createdBy],
		references: [appuser.id],
		relationName: "salesDeliveryNotes_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [salesDeliveryNotes.updatedBy],
		references: [appuser.id],
		relationName: "salesDeliveryNotes_updatedBy_appuser_id"
	}),
	salesDeliveryNoteItems: many(salesDeliveryNoteItems),
}));

export const salesDeliveryNoteItemsRelations = relations(salesDeliveryNoteItems, ({one}) => ({
	salesDeliveryNote: one(salesDeliveryNotes, {
		fields: [salesDeliveryNoteItems.deliveryNoteId],
		references: [salesDeliveryNotes.id]
	}),
	product: one(products, {
		fields: [salesDeliveryNoteItems.productId],
		references: [products.id]
	}),
}));

export const salesInvoicesRelations = relations(salesInvoices, ({one, many}) => ({
	customerProject: one(customerProjects, {
		fields: [salesInvoices.projectId],
		references: [customerProjects.id]
	}),
	warehouse: one(warehouses, {
		fields: [salesInvoices.warehouseId],
		references: [warehouses.id]
	}),
	customer: one(customers, {
		fields: [salesInvoices.customerId],
		references: [customers.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [salesInvoices.createdBy],
		references: [appuser.id],
		relationName: "salesInvoices_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [salesInvoices.updatedBy],
		references: [appuser.id],
		relationName: "salesInvoices_updatedBy_appuser_id"
	}),
	salesInvoiceItems: many(salesInvoiceItems),
	customerPaymentAllocations: many(customerPaymentAllocations),
}));

export const salesInvoiceItemsRelations = relations(salesInvoiceItems, ({one}) => ({
	salesInvoice: one(salesInvoices, {
		fields: [salesInvoiceItems.invoiceId],
		references: [salesInvoices.id]
	}),
	product: one(products, {
		fields: [salesInvoiceItems.productId],
		references: [products.id]
	}),
}));

export const salesReturnsRelations = relations(salesReturns, ({one, many}) => ({
	customer: one(customers, {
		fields: [salesReturns.customerId],
		references: [customers.id]
	}),
	warehouse: one(warehouses, {
		fields: [salesReturns.warehouseId],
		references: [warehouses.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [salesReturns.createdBy],
		references: [appuser.id],
		relationName: "salesReturns_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [salesReturns.updatedBy],
		references: [appuser.id],
		relationName: "salesReturns_updatedBy_appuser_id"
	}),
	salesReturnItems: many(salesReturnItems),
}));

export const salesReturnItemsRelations = relations(salesReturnItems, ({one}) => ({
	salesReturn: one(salesReturns, {
		fields: [salesReturnItems.returnId],
		references: [salesReturns.id]
	}),
	product: one(products, {
		fields: [salesReturnItems.productId],
		references: [products.id]
	}),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({one, many}) => ({
	supplier: one(suppliers, {
		fields: [purchaseOrders.supplierId],
		references: [suppliers.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [purchaseOrders.createdBy],
		references: [appuser.id],
		relationName: "purchaseOrders_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [purchaseOrders.updatedBy],
		references: [appuser.id],
		relationName: "purchaseOrders_updatedBy_appuser_id"
	}),
	purchaseOrderItems: many(purchaseOrderItems),
}));

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({one}) => ({
	purchaseOrder: one(purchaseOrders, {
		fields: [purchaseOrderItems.orderId],
		references: [purchaseOrders.id]
	}),
	product: one(products, {
		fields: [purchaseOrderItems.productId],
		references: [products.id]
	}),
}));

export const purchaseDeliveryNotesRelations = relations(purchaseDeliveryNotes, ({one, many}) => ({
	supplier: one(suppliers, {
		fields: [purchaseDeliveryNotes.supplierId],
		references: [suppliers.id]
	}),
	warehouse: one(warehouses, {
		fields: [purchaseDeliveryNotes.warehouseId],
		references: [warehouses.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [purchaseDeliveryNotes.createdBy],
		references: [appuser.id],
		relationName: "purchaseDeliveryNotes_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [purchaseDeliveryNotes.updatedBy],
		references: [appuser.id],
		relationName: "purchaseDeliveryNotes_updatedBy_appuser_id"
	}),
	purchaseDeliveryNoteItems: many(purchaseDeliveryNoteItems),
}));

export const purchaseDeliveryNoteItemsRelations = relations(purchaseDeliveryNoteItems, ({one}) => ({
	purchaseDeliveryNote: one(purchaseDeliveryNotes, {
		fields: [purchaseDeliveryNoteItems.deliveryNoteId],
		references: [purchaseDeliveryNotes.id]
	}),
	product: one(products, {
		fields: [purchaseDeliveryNoteItems.productId],
		references: [products.id]
	}),
}));

export const purchaseInvoicesRelations = relations(purchaseInvoices, ({one, many}) => ({
	warehouse: one(warehouses, {
		fields: [purchaseInvoices.warehouseId],
		references: [warehouses.id]
	}),
	supplier: one(suppliers, {
		fields: [purchaseInvoices.supplierId],
		references: [suppliers.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [purchaseInvoices.createdBy],
		references: [appuser.id],
		relationName: "purchaseInvoices_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [purchaseInvoices.updatedBy],
		references: [appuser.id],
		relationName: "purchaseInvoices_updatedBy_appuser_id"
	}),
	purchaseInvoiceItems: many(purchaseInvoiceItems),
	supplierPaymentAllocations: many(supplierPaymentAllocations),
}));

export const purchaseInvoiceItemsRelations = relations(purchaseInvoiceItems, ({one}) => ({
	purchaseInvoice: one(purchaseInvoices, {
		fields: [purchaseInvoiceItems.invoiceId],
		references: [purchaseInvoices.id]
	}),
	product: one(products, {
		fields: [purchaseInvoiceItems.productId],
		references: [products.id]
	}),
}));

export const purchaseReturnsRelations = relations(purchaseReturns, ({one, many}) => ({
	supplier: one(suppliers, {
		fields: [purchaseReturns.supplierId],
		references: [suppliers.id]
	}),
	warehouse: one(warehouses, {
		fields: [purchaseReturns.warehouseId],
		references: [warehouses.id]
	}),
	appuser_createdBy: one(appuser, {
		fields: [purchaseReturns.createdBy],
		references: [appuser.id],
		relationName: "purchaseReturns_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [purchaseReturns.updatedBy],
		references: [appuser.id],
		relationName: "purchaseReturns_updatedBy_appuser_id"
	}),
	purchaseReturnItems: many(purchaseReturnItems),
}));

export const purchaseReturnItemsRelations = relations(purchaseReturnItems, ({one}) => ({
	purchaseReturn: one(purchaseReturns, {
		fields: [purchaseReturnItems.returnId],
		references: [purchaseReturns.id]
	}),
	product: one(products, {
		fields: [purchaseReturnItems.productId],
		references: [products.id]
	}),
}));

export const customerPaymentsRelations = relations(customerPayments, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [customerPayments.createdBy],
		references: [appuser.id],
		relationName: "customerPayments_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [customerPayments.updatedBy],
		references: [appuser.id],
		relationName: "customerPayments_updatedBy_appuser_id"
	}),
	customerPaymentAllocations: many(customerPaymentAllocations),
}));

export const customerProductPricesRelations = relations(customerProductPrices, ({one}) => ({
	customer: one(customers, {
		fields: [customerProductPrices.customerId],
		references: [customers.id]
	}),
	product: one(products, {
		fields: [customerProductPrices.productId],
		references: [products.id]
	}),
}));

export const supplierPaymentsRelations = relations(supplierPayments, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [supplierPayments.createdBy],
		references: [appuser.id],
		relationName: "supplierPayments_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [supplierPayments.updatedBy],
		references: [appuser.id],
		relationName: "supplierPayments_updatedBy_appuser_id"
	}),
	supplierPaymentAllocations: many(supplierPaymentAllocations),
}));

export const tasksRelations = relations(tasks, ({one}) => ({
	worker: one(workers, {
		fields: [tasks.workerId],
		references: [workers.id]
	}),
	appuser: one(appuser, {
		fields: [tasks.createdBy],
		references: [appuser.id]
	}),
}));

export const workersRelations = relations(workers, ({many}) => ({
	tasks: many(tasks),
}));

export const budgetsRelations = relations(budgets, ({one, many}) => ({
	appuser_createdBy: one(appuser, {
		fields: [budgets.createdBy],
		references: [appuser.id],
		relationName: "budgets_createdBy_appuser_id"
	}),
	appuser_updatedBy: one(appuser, {
		fields: [budgets.updatedBy],
		references: [appuser.id],
		relationName: "budgets_updatedBy_appuser_id"
	}),
	expenses: many(expenses),
}));

export const expensesRelations = relations(expenses, ({one}) => ({
	budget: one(budgets, {
		fields: [expenses.budgetId],
		references: [budgets.id]
	}),
	appuser: one(appuser, {
		fields: [expenses.createdBy],
		references: [appuser.id]
	}),
}));

export const documentTemplatesRelations = relations(documentTemplates, ({one}) => ({
	appuser: one(appuser, {
		fields: [documentTemplates.createdBy],
		references: [appuser.id]
	}),
}));

export const notificationPreferenceRelations = relations(notificationPreference, ({one}) => ({
	appuser: one(appuser, {
		fields: [notificationPreference.userId],
		references: [appuser.id]
	}),
}));

export const settingsRelations = relations(settings, ({one}) => ({
	appuser: one(appuser, {
		fields: [settings.userId],
		references: [appuser.id]
	}),
}));

export const customerPaymentAllocationsRelations = relations(customerPaymentAllocations, ({one}) => ({
	customerPayment: one(customerPayments, {
		fields: [customerPaymentAllocations.paymentId],
		references: [customerPayments.id]
	}),
	salesInvoice: one(salesInvoices, {
		fields: [customerPaymentAllocations.invoiceId],
		references: [salesInvoices.id]
	}),
}));

export const supplierPaymentAllocationsRelations = relations(supplierPaymentAllocations, ({one}) => ({
	supplierPayment: one(supplierPayments, {
		fields: [supplierPaymentAllocations.paymentId],
		references: [supplierPayments.id]
	}),
	purchaseInvoice: one(purchaseInvoices, {
		fields: [supplierPaymentAllocations.invoiceId],
		references: [purchaseInvoices.id]
	}),
}));

export const auditLogsRelations = relations(auditLogs, ({one}) => ({
	appuser: one(appuser, {
		fields: [auditLogs.changedBy],
		references: [appuser.id]
	}),
}));

export const stockMovementsRelations = relations(stockMovements, ({one}) => ({
	warehouse: one(warehouses, {
		fields: [stockMovements.warehouseId],
		references: [warehouses.id]
	}),
	product: one(products, {
		fields: [stockMovements.productId],
		references: [products.id]
	}),
}));

export const notificationRelations = relations(notification, ({one}) => ({
	appuser: one(appuser, {
		fields: [notification.userId],
		references: [appuser.id]
	}),
}));

export const scheduledNotificationsRelations = relations(scheduledNotifications, ({one}) => ({
	appuser: one(appuser, {
		fields: [scheduledNotifications.userId],
		references: [appuser.id]
	}),
}));

export const stockRelations = relations(stock, ({one}) => ({
	warehouse: one(warehouses, {
		fields: [stock.warehouseId],
		references: [warehouses.id]
	}),
	product: one(products, {
		fields: [stock.productId],
		references: [products.id]
	}),
}));