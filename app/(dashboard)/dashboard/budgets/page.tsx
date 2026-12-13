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
      <PageHeader title="Budgets & Dépenses" description="Suivi et gestion de vos budgets et de vos dépenses." />
      <BudgetsClient 
        initialBudgets={budgets} 
        expenses={expenses}
      />
    </div>
  )
}
