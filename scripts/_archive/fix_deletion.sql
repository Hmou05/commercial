-- Fix Product Deletion blockages
-- 1. Add CASCADE to stock table
ALTER TABLE stock DROP CONSTRAINT IF EXISTS stock_product_id_fkey;
ALTER TABLE stock
ADD CONSTRAINT stock_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
-- 2. Add CASCADE to stock_movements table
-- Note: We cascade movements too, so deleting a product wipes its history. 
-- Alternatively, we could block it, but CASCADE is what the user likely expects when they want to delete.
ALTER TABLE stock_movements DROP CONSTRAINT IF EXISTS stock_movements_product_id_fkey;
ALTER TABLE stock_movements
ADD CONSTRAINT stock_movements_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
-- 3. Optimization: trg_init_cleanup_stock is now redundant for DELETE if we use CASCADE, 
-- but it's good to keep it as BEFORE DELETE if we want to do more granular cleanup.
-- For now, CASCADE is enough.