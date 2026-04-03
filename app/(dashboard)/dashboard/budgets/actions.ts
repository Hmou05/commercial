"use server"

import { query } from "@/lib/db"
import { revalidatePath } from "next/cache"

export async function createBudgetCategory(formData: FormData) {
    const name = formData.get("name") as string
    const description = formData.get("description") as string

    try {
        await query(
            "INSERT INTO budget_categories (name, description) VALUES ($1, $2)",
            [name, description]
        )
        revalidatePath("/dashboard/budgets")
        return { success: true }
    } catch (error) {
        return { error: "Failed to create category" }
    }
}

export async function createBudget(formData: FormData) {
    const category_id = Number(formData.get("category_id") as string)
    const amount = parseFloat(formData.get("amount") as string)
    const start_date = formData.get("start_date") as string
    const end_date = formData.get("end_date") as string
    const notes = formData.get("notes") as string

    try {
        await query(
            "INSERT INTO budgets (category_id, amount, start_date, end_date, notes) VALUES ($1, $2, $3, $4, $5)",
            [category_id, amount, start_date, end_date, notes]
        )
        revalidatePath("/dashboard/budgets")
        return { success: true }
    } catch (error) {
        return { error: "Failed to create budget" }
    }
}

export async function createExpense(formData: FormData) {
    const category_id = Number(formData.get("category_id") as string)
    const budget_id = formData.get("budget_id") ? Number(formData.get("budget_id") as string) : null
    const amount = parseFloat(formData.get("amount") as string)
    const date = formData.get("date") as string
    const description = formData.get("description") as string
    const payment_method = formData.get("payment_method") as string
    const reference_number = formData.get("reference_number") as string
    const type = formData.get("type") as string || 'one-time'

    try {
        await query(
            "INSERT INTO expenses (category_id, budget_id, amount, date, description, payment_method, reference_number, type) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
            [category_id, budget_id, amount, date, description, payment_method, reference_number, type]
        )
        revalidatePath("/dashboard/budgets")
        return { success: true }
    } catch (error) {
        return { error: "Failed to record expense" }
    }
}

export async function deleteBudget(id: number) {
    try {
        await query("DELETE FROM budgets WHERE id = $1", [Number(id)])
        revalidatePath("/dashboard/budgets")
        return { success: true, id, tableName: "budgets" }
    } catch (error) {
        return { error: "Failed to delete budget" }
    }
}

export async function deleteExpense(id: number) {
    try {
        await query("DELETE FROM expenses WHERE id = $1", [Number(id)])
        revalidatePath("/dashboard/budgets")
        return { success: true, id, tableName: "expenses" }
    } catch (error) {
        return { error: "Failed to delete expense" }
    }
}
