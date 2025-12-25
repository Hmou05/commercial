import { query } from "./lib/db";

async function checkSchema() {
    try {
        const columns = await query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'sales_invoices'
      ORDER BY ordinal_position;
    `);
        console.log("Columns for sales_invoices:");
        console.table(columns);
    } catch (error) {
        console.error("Error checking schema:", error);
    }
}

checkSchema();
