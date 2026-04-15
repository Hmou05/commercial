import { getBudgets, getExpenses } from "./queries"
import { BudgetsClient } from "./budgets-client"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function BudgetsPage() {
  const [budgets, expenses] = await Promise.all([
    getBudgets(),
    getExpenses()
  ])

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Gestion des Budgets & Dépenses" 
        description="Suivez vos budgets et enregistrez vos dépenses en temps réel." 
      />
      <BudgetsClient 
        initialBudgets={budgets} 
        expenses={expenses}
      />
    </div>
  )
}
