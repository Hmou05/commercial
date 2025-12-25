/**
 * Merges duplicated items in a document based on product_id/name and price.
 * Useful for displaying items in a cleaner way without changing database records.
 * 
 * @param items Array of document items (QuoteItem, InvoiceItem, etc.)
 * @returns { mergedItems: any[], conflicts: any[] } Merged items and any price conflicts
 */
export function mergeDocumentItems(items: any[]) {
    if (!items || items.length === 0) return { mergedItems: [], conflicts: [] };

    const merged: any[] = [];
    const conflicts: any[] = [];

    items.forEach((item) => {
        // We merge by product_id primarily, or product_name for services/manual entries
        const key = item.product_id || item.product_name;

        // Find if we already have this product at the SAME price
        const existingIndex = merged.findIndex((m) => {
            const sameProduct = (m.product_id || m.product_name) === key;
            const samePrice = Number(m.price).toFixed(2) === Number(item.price).toFixed(2);
            return sameProduct && samePrice;
        });

        if (existingIndex > -1) {
            // Same product, same price -> MERGE
            const existing = merged[existingIndex];
            existing.qty = Number(existing.qty) + Number(item.qty);
            // Recalculate total to fix any 0.00 displays
            existing.total = Number(existing.qty) * Number(existing.price);
        } else {
            // Check if same product but DIFFERENT price -> CONFLICT
            const otherPricesIndex = merged.findIndex((m) => (m.product_id || m.product_name) === key);

            if (otherPricesIndex > -1) {
                const existing = merged[otherPricesIndex];
                conflicts.push({
                    productName: item.product_name,
                    price1: Number(existing.price).toFixed(2),
                    price2: Number(item.price).toFixed(2)
                });
            }

            // Add as new entry (either it's new, or it's same product with different price)
            merged.push({
                ...item,
                total: Number(item.qty) * Number(item.price)
            });
        }
    });

    return { mergedItems: merged, conflicts };
}
