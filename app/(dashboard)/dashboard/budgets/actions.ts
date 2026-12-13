"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

// --- Budget Actions ---

export async function createBudget(data: any) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  try {
    await query(`
      INSERT INTO budgets (name, year, total_amount, spent_amount, created_by)
      VALUES ($1, $2, $3, $4, $5)
    `, [data.name, data.year, data.total_amount, data.spent_amount || 0, session.id])
    
    revalidatePath("/dashboard/budgets")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateBudget(id: number, data: any) {
  try {
    await query(`
      UPDATE budgets SET name=$1, year=$2, total_amount=$3, spent_amount=$4
      WHERE id = $5
    `, [data.name, data.year, data.total_amount, data.spent_amount, id])
    
    revalidatePath("/dashboard/budgets")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteBudget(id: number) {
  try {
    await query(`DELETE FROM budgets WHERE id = $1`, [id])
    revalidatePath("/dashboard/budgets")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: "Budget cannot be deleted" }
  }
}

// --- Expense Actions ---

export async function createExpense(formData: FormData) {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  const budget_id = formData.get("budget_id")
  const amount = parseFloat(formData.get("amount") as string)
  const date = formData.get("date") as string
  const description = formData.get("description") as string
  const payment_method = formData.get("payment_method") as string
  const type = formData.get("type") as string
  const reference_number = formData.get("reference_number") as string

  try {
    // 1. Record the expense
    await query(`
      INSERT INTO expenses (
        budget_id, amount, date, description, 
        payment_method, type, reference_number, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      budget_id || null, 
      amount, 
      date, 
      description, 
      payment_method, 
      type, 
      reference_number, 
      session.id
    ])

    // 2. If a budget was linked, update its spent_amount
    if (budget_id) {
      await query(`
        UPDATE budgets 
        SET spent_amount = spent_amount + $1 
        WHERE id = $2
      `, [amount, budget_id])
    }
    
    revalidatePath("/dashboard/budgets")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteExpense(id: number) {
  try {
    // Get expense details first to revert budget amount if needed
    const expense = await query<any>(`SELECT * FROM expenses WHERE id = $1`, [id])
    if (expense.length > 0) {
      const { budget_id, amount } = expense[0]
      if (budget_id) {
        await query(`
          UPDATE budgets 
          SET spent_amount = spent_amount - $1 
          WHERE id = $2
        `, [amount, budget_id])
      }
    }

    await query(`DELETE FROM expenses WHERE id = $1`, [id])
    revalidatePath("/dashboard/budgets")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
