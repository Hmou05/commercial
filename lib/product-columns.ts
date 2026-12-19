// Columns of the `products` table (aliased as `p`) for queries whose rows are
// passed to Client Components. `image_data` (bytea) is deliberately excluded:
// pg returns it as a Buffer, which React cannot serialize across the
// Server → Client Component boundary ("Uint8Array objects are not supported").
// Document forms never render product images. The products page selects its
// own columns from v_products and base64-encodes image_data there.
export const PRODUCT_COLUMNS = `
    p.id, p.category_id, p.name, p.image_url, p.product_type, p.buy_price_ht,
    p.tax_id, p.buy_price_ttc, p.pricing, p.percentage, p.sell_price,
    p.stock_alert, p.installation_cost, p.created_by, p.updated_by,
    p.created_at, p.updated_at
  `
