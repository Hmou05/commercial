"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BudgetCategoryForm } from "./budget-category-form"
import { ExpenseForm } from "./expense-form"
import { formatCurrency } from "@/lib/utils"
import {
    Plus,
    Trash2,
    TrendingDown,
    BarChart3,
    Receipt,
    AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { deleteBudget, deleteExpense, createBudget } from "./actions"
import { undoDelete } from "@/lib/undo-actions"
import { toast } from "sonner"
import { Progress } from "@/components/ui/progress"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface BudgetsClientProps {
    categories: any[]
    budgets: any[]
    expenses: any[]
    overview: any[]
}

import { useRouter } from "next/navigation"

export default function BudgetsClient({ categories, budgets, expenses, overview }: BudgetsClientProps) {
    const router = useRouter()
    const [budgetDialogOpen, setBudgetDialogOpen] = useState(false)
    const [deleteId, setDeleteId] = useState<number | null>(null)
    const [deleteType, setDeleteType] = useState<"budget" | "expense" | null>(null)
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [loading, setLoading] = useState<string | null>(null)

    async function handleDelete() {
        if (!deleteId || !deleteType) return
        setLoading(deleteId.toString())

        let result: any
        let label = ""

        if (deleteType === "budget") {
            result = await deleteBudget(deleteId)
            label = "Budget supprimé"
        } else {
            result = await deleteExpense(deleteId)
            label = "Dépense supprimée"
        }

        if (result && result.success) {
            const { id, tableName } = result as { id: number, tableName: string }
            toast.success(label, {
                action: {
                    label: "Annuler",
                    onClick: async () => {
                        const undoResult = await undoDelete(tableName, id)
                        if (undoResult.success) {
                            toast.success("Élément restauré")
                            router.refresh()
                        } else {
                            toast.error(undoResult.error || "Échec de la restauration")
                        }
                    }
                },
                duration: 5000
            })
            router.refresh()
        } else {
            toast.error(result?.error || "Erreur lors de la suppression")
        }

        setLoading(null)
        setDeleteId(null)
        setDeleteType(null)
    }

    async function handleDeleteBudget(id: number) {
        setDeleteId(id)
        setDeleteType("budget")
        setDeleteConfirmOpen(true)
    }

    async function handleDeleteExpense(id: number) {
        setDeleteId(id)
        setDeleteType("expense")
        setDeleteConfirmOpen(true)
    }

    async function handleCreateBudget(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        const result = await createBudget(formData)
        if (result.success) {
            toast.success("Budget créé")
            setBudgetDialogOpen(false)
        } else {
            toast.error(result.error || "Erreur")
        }
    }

    const totalSpent = expenses.reduce((acc, curr) => acc + parseFloat(curr.amount), 0)

    return (
        <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-red-500 shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Dépensé</p>
                                <p className="text-2xl font-black text-gray-900 mt-1">{formatCurrency(totalSpent)}</p>
                            </div>
                            <div className="bg-red-100 p-2.5 rounded-xl">
                                <TrendingDown className="h-6 w-6 text-red-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-l-4 border-l-blue-500 shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Catégories Actives</p>
                                <p className="text-2xl font-black text-gray-900 mt-1">{categories.length}</p>
                            </div>
                            <div className="bg-blue-100 p-2.5 rounded-xl">
                                <BarChart3 className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500 shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">État Global</p>
                                <p className="text-2xl font-black text-gray-900 mt-1">
                                    {totalSpent > overview.reduce((acc, c) => acc + (parseFloat(c.total_budgeted) || 0), 0) ? "Dépassement" : "Sain"}
                                </p>
                            </div>
                            <div className="bg-green-100 p-2.5 rounded-xl">
                                <TrendingDown className="h-6 w-6 text-green-600 rotate-180" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList className="h-10 w-fit mb-4">
                    <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
                    <TabsTrigger value="budgets">Allocations Budgétaires</TabsTrigger>
                    <TabsTrigger value="history">Historique des Dépenses</TabsTrigger>
                    <TabsTrigger value="categories">Catégories</TabsTrigger>
                </TabsList>

                <TabsContent value="overview">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {overview.map((item: any) => {
                            const percentage = item.total_budgeted > 0
                                ? (item.total_spent / item.total_budgeted) * 100
                                : 0
                            return (
                                <Card key={item.category_id} className="shadow-sm">
                                    <CardHeader className="pb-2">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-base font-bold">{item.category_name}</CardTitle>
                                            <span className="text-xs font-bold bg-muted px-2 py-1 rounded truncate">
                                                {percentage.toFixed(1)}% Consommé
                                            </span>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Budgeté: {formatCurrency(item.total_budgeted)}</span>
                                            <span className="font-bold">Dépensé: {formatCurrency(item.total_spent)}</span>
                                        </div>
                                        <Progress
                                            value={percentage}
                                            className={`h-2 ${percentage > 90 ? "bg-red-100 [&>div]:bg-red-500" : percentage > 70 ? "bg-orange-100 [&>div]:bg-orange-500" : "bg-green-100 [&>div]:bg-green-500"}`}
                                        />
                                        {percentage > 100 && (
                                            <div className="flex items-center gap-2 text-red-600 text-[10px] font-bold uppercase tracking-widest">
                                                <AlertCircle className="h-4 w-4" />
                                                Budget Dépassé de {formatCurrency(item.total_spent - item.total_budgeted)}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>
                </TabsContent>

                <TabsContent value="budgets">
                    <Card className="shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Allocations</CardTitle>
                                <CardDescription>Planifiez vos budgets par période et catégorie.</CardDescription>
                            </div>
                            <Dialog open={budgetDialogOpen} onOpenChange={setBudgetDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button size="sm" className="gap-2">
                                        <Plus className="h-4 w-4" />
                                        Ajouter un Budget
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Définir un Budget</DialogTitle>
                                    </DialogHeader>
                                    <form onSubmit={handleCreateBudget} className="space-y-4 pt-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="category_id">Catégorie</Label>
                                            <Select name="category_id" required>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Choisir..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {categories.map((cat) => (
                                                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="amount">Montant (MAD)</Label>
                                                <Input id="amount" name="amount" type="number" step="0.01" required />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="start_date">Début</Label>
                                                <Input id="start_date" name="start_date" type="date" required />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="end_date">Fin</Label>
                                                <Input id="end_date" name="end_date" type="date" required />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="notes">Notes</Label>
                                                <Input id="notes" name="notes" placeholder="Optionnel..." />
                                            </div>
                                        </div>
                                        <Button type="submit" className="w-full">Enregistrer</Button>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-muted-foreground text-xs uppercase tracking-wider">
                                        <th className="text-left py-3 font-bold">Catégorie</th>
                                        <th className="text-right py-3 font-bold">Montant</th>
                                        <th className="text-left py-3 px-4 font-bold">Période</th>
                                        <th className="text-right py-3 font-bold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {budgets.map((b) => (
                                        <tr key={b.id} className="hover:bg-muted/50 transition-colors">
                                            <td className="py-4 font-bold">{b.category_name}</td>
                                            <td className="py-4 text-right font-black text-primary">{formatCurrency(b.amount)}</td>
                                            <td className="py-4 px-4 text-xs">
                                                {new Date(b.start_date).toLocaleDateString()} au {new Date(b.end_date).toLocaleDateString()}
                                            </td>
                                            <td className="py-4 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                                    onClick={() => handleDeleteBudget(b.id)}
                                                    disabled={loading === b.id.toString()}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="history">
                    <Card className="shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Journal des Dépenses</CardTitle>
                                <CardDescription>Liste de toutes les dépenses enregistrées.</CardDescription>
                            </div>
                            <ExpenseForm categories={categories} budgets={budgets} />
                        </CardHeader>
                        <CardContent>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-muted-foreground text-xs uppercase tracking-wider">
                                        <th className="text-left py-3 font-bold">Date</th>
                                        <th className="text-left py-3 font-bold">Catégorie</th>
                                        <th className="text-left py-3 font-bold">Type</th>
                                        <th className="text-left py-3 font-bold">Description</th>
                                        <th className="text-right py-3 font-bold">Montant</th>
                                        <th className="text-right py-3 font-bold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {expenses.map((e) => (
                                        <tr key={e.id} className="hover:bg-muted/50 transition-colors">
                                            <td className="py-4">{new Date(e.date).toLocaleDateString()}</td>
                                            <td className="py-4">
                                                <span className="bg-muted px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                                                    {e.category_name}
                                                </span>
                                            </td>
                                            <td className="py-4">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${e.type === 'monthly' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                                                    {e.type === 'monthly' ? 'Mensuel' : 'Unitaire'}
                                                </span>
                                            </td>
                                            <td className="py-4 text-muted-foreground">{e.description}</td>
                                            <td className="py-4 text-right font-black text-red-600">{formatCurrency(e.amount)}</td>
                                            <td className="py-4 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                                    onClick={() => handleDeleteExpense(e.id)}
                                                    disabled={loading === e.id.toString()}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="categories">
                    <Card className="shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Catégories de Dépenses</CardTitle>
                                <CardDescription>Configurez vos centres de coûts.</CardDescription>
                            </div>
                            <BudgetCategoryForm />
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {categories.map((cat) => (
                                    <div key={cat.id} className="p-4 border rounded-xl flex items-center justify-between group hover:border-primary/50 transition-colors">
                                        <div>
                                            <p className="font-bold text-sm tracking-tight">{cat.name}</p>
                                            {cat.description && (
                                                <p className="text-[10px] text-muted-foreground mt-1 line-clamp-1">{cat.description}</p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <DeleteConfirmDialog
                open={deleteConfirmOpen}
                onOpenChange={setDeleteConfirmOpen}
                onConfirm={handleDelete}
                title={deleteType === "budget" ? "Supprimer le budget" : "Supprimer la dépense"}
                description={deleteType === "budget" ? "Voulez-vous vraiment supprimer ce budget ?" : "Voulez-vous vraiment supprimer cette dépense ?"}
                confirmText="Supprimer"
                cancelText="Annuler"
            />
        </div>
    )
}
