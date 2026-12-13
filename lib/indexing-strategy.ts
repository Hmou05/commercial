export const indexingRecommendations = {
  frequently_searched_fields: [
    "Customer.name",
    "Customer.email",
    "Product.name",
    "Supplier.name",
    "Quote.customer_id",
    "CustomerInvoice.customer_id",
    "SupplierInvoice.supplier_id",
  ],
  join_fields: ["Customer.id", "Product.id", "Supplier.id", "Quote.id", "CustomerInvoice.id", "SupplierInvoice.id"],
  date_range_fields: [
    "Quote.created_at",
    "CustomerInvoice.created_at",
    "SupplierInvoice.created_at",
    "StockMovement.movement_date",
  ],
  composite_indexes: [
    { table: "CustomerInvoice", fields: ["customer_id", "paid", "created_at"] },
    { table: "SupplierInvoice", fields: ["supplier_id", "paid", "created_at"] },
    { table: "Stock", fields: ["product_id", "warehouse_id"] },
    { table: "StockMovement", fields: ["product_id", "warehouse_id", "movement_date"] },
  ],
  recommended_sql: `
    -- Recommended indexes for performance optimization
    CREATE INDEX idx_customer_name ON Customer(name);
    CREATE INDEX idx_customer_email ON Customer(email);
    CREATE INDEX idx_product_name ON Product(name);
    CREATE INDEX idx_supplier_name ON Supplier(name);
    CREATE INDEX idx_quote_customer_created ON Quote(customer_id, created_at DESC);
    CREATE INDEX idx_customer_invoice_customer_paid ON CustomerInvoice(customer_id, paid, created_at DESC);
    CREATE INDEX idx_supplier_invoice_supplier_paid ON SupplierInvoice(supplier_id, paid, created_at DESC);
    CREATE INDEX idx_stock_product_warehouse ON Stock(product_id, warehouse_id);
    CREATE INDEX idx_stock_movement_date ON StockMovement(product_id, movement_date DESC);
  `,
}
