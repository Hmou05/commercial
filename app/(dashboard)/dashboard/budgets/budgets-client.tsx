"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus, Pencil, Trash2, ListFilter } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency } from "@/lib/utils"
import { deleteBudget, deleteExpense } from "./actions"
import { toast } from "sonner"
import { BudgetForm } from "./budget-form"
import { ExpenseForm } from "./expense-form"

interface BudgetsClientProps {
    initialBudgets: any[]
    expenses: any[]
}

export function BudgetsClient({ initialBudgets, expenses }: BudgetsClientProps) {
    const [budgets, setBudgets] = useState(initialBudgets)
    const [isBudgetFormOpen, setIsBudgetFormOpen] = useState(false)
    const [selectedBudget, setSelectedBudget] = useState<any | null>(null)

    const handleOpenNewBudget = () => {
        setSelectedBudget(null)
        setIsBudgetFormOpen(true)
    }

    const handleOpenEditBudget = (b: any) => {
        setSelectedBudget(b)
        setIsBudgetFormOpen(true)
    }

    const handleDeleteBudget = async (id: string) => {
        if (!confirm("Voulez-vous vraiment supprimer ce budget ?")) return

        const result = await deleteBudget(id)
        if (result.success) {
            toast.success("Budget supprimÃ©")
            setBudgets(budgets.filter((b) => b.id !== id))
        } else {
            toast.error(result.error || "Ã‰chec de la suppression")
        }
    }

    const handleDeleteExpense = async (id: string) => {
        if (!confirm("Voulez-vous vraiment supprimer cette dÃ©pense ?")) return
        const result = await deleteExpense(id)
        if (result.success) {
            toast.success("DÃ©pense supprimÃ©e")
            window.location.reload()
        }
    }

    const onSaved = () => {
        setIsBudgetFormOpen(false)
        window.location.reload()
    }

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-muted border-none shadow-sm ">
                    <CardContent className="p-4 flex flex-col justify-between">
                        <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total AllouÃ© ({new Date().getFullYear()})</p>
                        <h3 className="text-2xl font-bold mt-2 font-mono">
                            {formatCurrency(budgets.reduce((acc, curr) => acc + Number(curr.total_amount), 0))}
                        </h3>
                    </CardContent>
                </Card>
                <Card className="bg-rose-50 border-none shadow-sm dark:bg-rose-900/10">
                    <CardContent className="p-4 flex flex-col justify-between">
                        <p className="text-sm font-medium text-rose-600 dark:text-rose-400 uppercase tracking-wider">DÃ©penses Totales</p>
                        <h3 className="text-2xl font-bold mt-2 text-rose-700 dark:text-rose-300 font-mono">
                            {formatCurrency(budgets.reduce((acc, curr) => acc + Number(curr.spent_amount), 0))}
                        </h3>
                    </CardContent>
                </Card>
                <Card className="bg-emerald-50 border-none shadow-sm dark:bg-emerald-900/10">
                    <CardContent className="p-4 flex flex-col justify-between">
                        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Reste Ã  DÃ©penser</p>
                        <h3 className="text-2xl font-bold mt-2 text-emerald-700 dark:text-emerald-300 font-mono">
                            {formatCurrency(budgets.reduce((acc, curr) => acc + (Number(curr.total_amount) - Number(curr.spent_amount)), 0))}
                        </h3>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="budgets" className="w-full">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                    <TabsList className="bg-muted ">
                        <TabsTrigger value="budgets" className="px-6">Budgets Annuels</TabsTrigger>
                        <TabsTrigger value="expenses" className="px-6">Journal des DÃ©penses</TabsTrigger>
                    </TabsList>
                    
                    <div className="flex gap-2">
                        <ExpenseForm budgets={budgets} />
                        <Button onClick={handleOpenNewBudget} className="bg-primary gap-2">
                            <Plus className="h-4 w-4" /> Nouveau Budget
                        </Button>
                    </div>
                </div>

                <TabsContent value="budgets" className="mt-0">
                    <Card className="border-none shadow-xl overflow-hidden">
                        <CardHeader className="bg-muted py-4 px-6 border-b">
                            <CardTitle className="text-base flex items-center gap-2">
                                <ListFilter className="h-4 w-4" />
                                Liste des Budgets
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-muted">
                                    <TableRow>
                                        <TableHead className="px-6">Budget / Nom</TableHead>
                                        <TableHead>AnnÃ©e</TableHead>
                                        <TableHead className="text-right">Allocation</TableHead>
                                        <TableHead className="text-right">DÃ©pensÃ©</TableHead>
                                        <TableHead className="text-center w-[250px]">Utilisation</TableHead>
                                        <TableHead className="w-[100px] text-right px-6">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {budgets.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                                                Aucun budget configurÃ© pour le moment.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        budgets.map((budget) => {
                                            const total = Number(budget.total_amount)
                                            const spent = Number(budget.spent_amount)
                                            const percentage = total > 0 ? (spent / total) * 100 : 0
                                            const isOver = percentage > 100

                                            return (
                                                <TableRow key={budget.id} className="hover:bg-muted hover:bg-accent transition-colors">
                                                    <TableCell className="font-semibold px-6">{budget.name}</TableCell>
                                                    <TableCell className="text-muted-foreground">{budget.year}</TableCell>
                                                    <TableCell className="text-right font-medium text-foreground ">{formatCurrency(total)}</TableCell>
                                                    <TableCell className="text-right text-rose-600 dark:text-rose-400 font-mono">{formatCurrency(spent)}</TableCell>
                                                    <TableCell className="px-6">
                                                        <div className="space-y-1.5">
                                                            <div className="flex justify-between text-[11px] font-medium">
                                                                <span className={isOver ? 'text-rose-600' : 'text-muted-foreground'}>
                                                                    {percentage.toFixed(1)}% {isOver && '(DÃ©passement)'}
                                                                </span>
                                                                <span className="text-muted-foreground">{formatCurrency(total - spent)} restants</span>
                                                            </div>
                                                            <Progress 
                                                                value={Math.min(percentage, 100)} 
                                                                className={`h-1.5 transition-all ${isOver ? '[&>div]:bg-rose-500' : '[&>div]:bg-emerald-500'}`} 
                                                            />
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right px-6">
                                                        <div className="flex justify-end gap-1">
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-indigo-500" onClick={() => handleOpenEditBudget(budget)}>
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500" onClick={() => handleDeleteBudget(budget.id)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="expenses" className="mt-0">
                    <Card className="border-none shadow-xl overflow-hidden">
                        <CardHeader className="bg-muted py-4 px-6 border-b">
                            <CardTitle className="text-base">Journal des DÃ©penses</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-muted">
                                    <TableRow>
                                        <TableHead className="px-6">Date</TableHead>
                                        <TableHead>Description / RÃ©fÃ©rence</TableHead>
                                        <TableHead>Budget LiÃ©</TableHead>
                                        <TableHead>Paiement</TableHead>
                                        <TableHead className="text-right">Montant</TableHead>
                                        <TableHead className="w-[60px] px-6"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {expenses.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                                Aucune dÃ©pense enregistrÃ©e.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        expenses.map((expense) => (
                                            <TableRow key={expense.id} className="hover:bg-muted transition-colors border-b last:border-0">
                                                <TableCell className="px-6 text-sm">
                                                    {new Date(expense.date).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="text-sm font-medium">{expense.description}</div>
                                                    {expense.reference_number && (
                                                        <div className="text-[11px] text-muted-foreground">Ref: {expense.reference_number}</div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-sm text-muted-foreground">
                                                    {expense.budget_name || '-'}
                                                </TableCell>
                                                <TableCell className="text-[11px] uppercase text-muted-foreground">
                                                    {expense.payment_method}
                                                </TableCell>
                                                <TableCell className="text-right font-bold text-foreground font-mono">
                                                    -{formatCurrency(Number(expense.amount))}
                                                </TableCell>
                                                <TableCell className="px-6">
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-400 hover:text-rose-600" onClick={() => handleDeleteExpense(expense.id)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <BudgetForm 
                open={isBudgetFormOpen} 
                onOpenChange={setIsBudgetFormOpen} 
                initialData={selectedBudget} 
                onSaved={onSaved} 
            />
        </div>
    )
}
