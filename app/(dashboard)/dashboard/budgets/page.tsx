import { getBudgetCategories, getBudgets, getExpenses, getBudgetsOverView } from "./queries";
import BudgetsClient from "./budgets-client";
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header";

export default async function BudgetsPage() {
    const [categories, budgets, expenses, overview] = await Promise.all([
        getBudgetCategories(),
        getBudgets(),
        getExpenses(),
        getBudgetsOverView(),
    ])

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-1">
                <PageHeader title="Budgets & Dépenses" description="Manage your budgets and track actual spending." />
                <BudgetsClient
                    categories={categories}
                    budgets={budgets}
                    expenses={expenses}
                    overview={overview}
                />
            </div>
        </div>
    )
}
