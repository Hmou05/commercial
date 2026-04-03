import { query, queryOne } from "@/lib/db"

export async function getBudgetCategories() {
    try {
        return await query(`SELECT * FROM budget_categories ORDER BY name ASC`)
    } catch (error) {
        console.error("Error fetching budget categories:", error)
        return []
    }
}

export async function getBudgets() {
    try {
        return await query(`
      SELECT b.*, bc.name as category_name 
      FROM budgets b
      JOIN budget_categories bc ON b.category_id = bc.id
      ORDER BY b.start_date DESC
    `)
    } catch (error) {
        console.error("Error fetching budgets:", error)
        return []
    }
}

export async function getExpenses() {
    try {
        return await query(`
      SELECT e.*, bc.name as category_name, b.amount as budget_amount
      FROM expenses e
      LEFT JOIN budget_categories bc ON e.category_id = bc.id
      LEFT JOIN budgets b ON e.budget_id = b.id
      ORDER BY e.date DESC
    `)
    } catch (error) {
        console.error("Error fetching expenses:", error)
        return []
    }
}

export async function getBudgetsOverView() {
    try {
        return await query(`
      SELECT 
        bc.id as category_id,
        bc.name as category_name,
        COALESCE(SUM(b.amount), 0) as total_budgeted,
        COALESCE((
          SELECT SUM(amount) 
          FROM expenses 
          WHERE category_id = bc.id
        ), 0) as total_spent
      FROM budget_categories bc
      LEFT JOIN budgets b ON bc.id = b.category_id
      GROUP BY bc.id, bc.name
    `)
    } catch (error) {
        console.error("Error fetching budget overview:", error)
        return []
    }
}
