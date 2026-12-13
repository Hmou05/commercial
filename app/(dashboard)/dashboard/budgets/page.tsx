import { getBudgets, getExpenses } from "./queries"
import { BudgetsClient } from "./budgets-client"
import PageHeader from "@/components/layout/PageHeader"

export default async function BudgetsPage() {
  const [budgets, expenses] = await Promise.all([
    getBudgets(),
    getExpenses()
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="Budgets & Expenses" description="Track and manage your budgets and expenses effectively." />
      <BudgetsClient 
        initialBudgets={budgets} 
        expenses={expenses}
      />
    </div>
  )
}
