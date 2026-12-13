/**
 * Merges duplicated items in a document based on product_id/name and price.
 * Useful for displaying items in a cleaner way without changing database records.
 * 
 * @param items Array of document items (QuoteItem, InvoiceItem, etc.)
 * @param options { preventMerge?: boolean } Options to control merging behavior
 * @returns { mergedItems: any[] } Merged items
 */
export function mergeDocumentItems(items: any[], options: { preventMerge?: boolean } = {}) {
    if (!items || items.length === 0) return { mergedItems: [] };
    if (options.preventMerge) return { mergedItems: items };

    const merged: any[] = [];

    items.forEach((item) => {
        // We merge by product_id primarily, or product_name for services/manual entries
        const key = item.product_id || item.product_name;

        // Find if we already have this product AT THE SAME PRICE
        const existingIndex = merged.findIndex((m) => {
            const sameProduct = (m.product_id || m.product_name) === key;
            const samePrice = Number(m.price).toFixed(2) === Number(item.price).toFixed(2);
            return sameProduct && samePrice;
        });

        if (existingIndex > -1) {
            // Same product, same price -> MERGE
            const existing = merged[existingIndex];
            existing.qty = Number(existing.qty) + Number(item.qty);
            existing.total = Number(existing.qty) * Number(existing.price);
        } else {
            // Add as new entry
            merged.push({
                ...item,
                total: Number(item.qty) * Number(item.price)
            });
        }
    });

    return { mergedItems: merged };
}
