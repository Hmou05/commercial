import { query, queryOne } from "@/lib/db"

export async function getBudgets() {
    try {
        return await query(`
      SELECT b.*, u.first_name || ' ' || u.last_name as created_by_name 
      FROM budgets b 
      LEFT JOIN appuser u ON b.created_by = u.id
      ORDER BY b.year DESC, b.name ASC
    `)
    } catch (error) {
        console.error("Error fetching budgets:", error)
        return []
    }
}

export async function getExpenses() {
    try {
        return await query(`
      SELECT e.*, b.name as budget_name
      FROM expenses e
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
        // Global overview without categories
        return await queryOne(`
      SELECT 
        COALESCE(SUM(total_amount), 0) as total_budgeted,
        COALESCE(SUM(spent_amount), 0) as total_spent
      FROM budgets
    `)
    } catch (error) {
        console.error("Error fetching budget overview:", error)
        return { total_budgeted: 0, total_spent: 0 }
    }
}
