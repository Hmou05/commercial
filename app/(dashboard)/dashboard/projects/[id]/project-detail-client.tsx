"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { StatusBadge, statusToneOf } from "@/components/ui/status-badge"
import { DatePicker } from "@/components/ui/date-picker"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ArrowLeft,
  Eye,
  FileBox,
  FileText,
  Pencil,
  Receipt,
  Trash2,
  Truck,
} from "lucide-react"
import { toast } from "sonner"
import { formatCurrency } from "@/lib/utils"
import { deleteProject, setProjectStatus, updateProject } from "../actions"
import { createDeliveryNoteFromQuote } from "../../sales/delivery-notes/actions"
import type { ProjectDocumentRef } from "../actions"
import { ProjectDocumentSheet } from "../document-sheet"
import type { CustomerProject, Quote } from "@/lib/types"

const STATUS_LABELS: Record<string, string> = {
  active: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
}

interface ProjectStats {
  budget_total: number
  quote_count: number
  quote_accepted_count: number
  delivered_total: number
  delivery_note_count: number
  invoiced_total: number
  invoice_count: number
  paid_total: number
  payment_count: number
}

type QuoteRow = Quote

interface DeliveryNoteRow {
  id: string
  delivery_note_number: number
  date: string
  total_ttc: number
  status: string
  invoiced: boolean
}

interface InvoiceRow {
  id: string
  invoice_number: number
  date: string
  due_date: string | null
  total_ttc: number
  amount_paid: number
  status: string
}

interface PaymentRow {
  id: string
  payment_number: number
  amount: number
  method: string
  created_at: string
  invoice_number: number | null
  invoice_count: number
}

interface ProjectDetailClientProps {
  project: CustomerProject
  stats: ProjectStats
  quotes: QuoteRow[]
  deliveryNotes: DeliveryNoteRow[]
  invoices: InvoiceRow[]
  payments: PaymentRow[]
  hasDocuments: boolean
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("fr-FR")
}

// Local calendar date as a plain YYYY-MM-DD string (see projects-client).
function toDateString(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function ProjectDetailClient({
  project,
  stats,
  quotes,
  deliveryNotes,
  invoices,
  payments,
  hasDocuments,
}: ProjectDetailClientProps) {
  const router = useRouter()
  const projectHref = `/dashboard/projects/${project.id}`
  const [saving, setSaving] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    title: project.title,
    description: project.description ?? "",
  })
  const [editStart, setEditStart] = useState<Date | undefined>(
    project.start_date ? new Date(project.start_date) : undefined,
  )
  const [editDue, setEditDue] = useState<Date | undefined>(
    project.due_date ? new Date(project.due_date) : undefined,
  )
  // Documents open in a side sheet instead of navigating away.
  const [sheetDoc, setSheetDoc] = useState<ProjectDocumentRef | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  function openSheet(docRef: ProjectDocumentRef) {
    setSheetDoc(docRef)
    setSheetOpen(true)
  }

  const budget = Number(stats.budget_total ?? 0)
  // The budget is consumed by what is delivered (delivery notes), not by
  // invoices — invoices are the billing view, payments the cash view.
  const delivered = Number(stats.delivered_total ?? 0)
  const invoiced = Number(stats.invoiced_total ?? 0)
  const paid = Number(stats.paid_total ?? 0)
  const remaining = Math.max(0, invoiced - paid)
  const budgetUsage = budget > 0 ? Math.min(100, Math.round((delivered / budget) * 100)) : 0
  const cashRate = invoiced > 0 ? Math.min(100, Math.round((paid / invoiced) * 100)) : 0
  const overBudget = delivered > budget

  async function handleStatusChange(status: string) {
    setSaving(true)
    try {
      const result = await setProjectStatus(project.id, status)
      if (result.success) {
        toast.success("Statut du projet mis à jour")
        router.refresh()
      } else {
        toast.error(result.error || "Échec du changement de statut")
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleEditSave() {
    if (!editForm.title.trim()) {
      toast.error("Veuillez saisir un titre de projet")
      return
    }
    setSaving(true)
    try {
      const result = await updateProject(project.id, {
        title: editForm.title,
        description: editForm.description,
        start_date: editStart ? toDateString(editStart) : null,
        due_date: editDue ? toDateString(editDue) : null,
      })
      if (result.success) {
        toast.success("Projet mis à jour")
        setEditOpen(false)
        router.refresh()
      } else {
        toast.error(result.error || "Échec de la mise à jour")
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setSaving(true)
    try {
      const result = await deleteProject(project.id)
      if (result.success) {
        toast.success("Projet supprimé")
        router.push("/dashboard/projects")
      } else {
        toast.error(result.error || "Échec de la suppression")
        setDeleteOpen(false)
      }
    } finally {
      setSaving(false)
    }
  }

  async function convertQuoteToDeliveryNote(quoteId: string) {
    const result = await createDeliveryNoteFromQuote(quoteId)
    if (result.success && result.id) {
      toast.success("Bon de livraison créé depuis le devis")
      router.push(`/dashboard/sales/delivery-notes/${result.id}`)
    } else {
      toast.error(result.error || "Échec de la conversion")
    }
  }

  const statCards = [
    {
      label: "Budget (devis)",
      value: formatCurrency(budget),
      hint: `${stats.quote_count} devis · ${stats.quote_accepted_count} acceptés`,
    },
    {
      label: "Livré (BL)",
      value: formatCurrency(delivered),
      hint: `${stats.delivery_note_count} bons de livraison`,
    },
    {
      label: "Facturé",
      value: formatCurrency(invoiced),
      hint: `${stats.invoice_count} factures`,
    },
    {
      label: "Payé",
      value: formatCurrency(paid),
      hint: `${stats.payment_count} paiements`,
    },
    {
      label: "Reste à payer",
      value: formatCurrency(remaining),
      hint: remaining > 0 ? "En attente d'encaissement" : "Soldé",
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" size="icon" asChild>
          <Link href="/dashboard/projects" aria-label="Retour aux projets">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <StatusBadge tone={statusToneOf(project.status)}>
          {STATUS_LABELS[project.status] ?? project.status}
        </StatusBadge>
        <Link
          href={`/dashboard/customers`}
          className="text-sm text-muted-foreground hover:text-primary"
        >
          {project.customer_name}
        </Link>
        <span className="text-xs text-muted-foreground">
          {formatDate(project.start_date)} → {formatDate(project.due_date)}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <Select value={project.status} onValueChange={handleStatusChange} disabled={saving}>
            <SelectTrigger className="h-9 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">En cours</SelectItem>
              <SelectItem value="completed">Terminé</SelectItem>
              <SelectItem value="cancelled">Annulé</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Modifier
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={hasDocuments}
            title={hasDocuments ? "Impossible : des documents sont rattachés au projet" : "Supprimer le projet"}
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Supprimer
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{card.value}</div>
              <p className="mt-1 text-xs text-muted-foreground">{card.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Consommation du budget (livré / devis) : <span className="font-medium text-foreground">{budgetUsage}%</span>
            </span>
            <span className="text-muted-foreground">
              Encaissement (payé / facturé) : <span className="font-medium text-foreground">{cashRate}%</span>
            </span>
          </div>
          <Progress value={overBudget ? 100 : budgetUsage} className={overBudget ? "h-2 bg-red-200" : "h-2"} />
        </CardContent>
      </Card>

      <Tabs defaultValue="quotes" className="space-y-4">
        <div className="flex items-center gap-3">
          <TabsList className="h-10">
            <TabsTrigger value="quotes">Devis ({stats.quote_count})</TabsTrigger>
            <TabsTrigger value="delivery">Livraisons ({stats.delivery_note_count})</TabsTrigger>
            <TabsTrigger value="invoices">Factures ({stats.invoice_count})</TabsTrigger>
            <TabsTrigger value="payments">Paiements ({stats.payment_count})</TabsTrigger>
          </TabsList>
          <span className="ml-auto flex gap-2">
            <Button type="button" size="sm" variant="outline" asChild>
              <Link href={`/dashboard/sales/quotes/new?project=${project.id}`}>
                <FileText className="mr-2 h-4 w-4" />
                Nouveau devis
              </Link>
            </Button>
            <Button type="button" size="sm" variant="outline" asChild>
              <Link href={`/dashboard/sales/delivery-notes/new?project=${project.id}`}>
                <Truck className="mr-2 h-4 w-4" />
                Nouveau BL
              </Link>
            </Button>
            <Button type="button" size="sm" variant="outline" asChild>
              <Link href={`/dashboard/sales/invoices/new?project=${project.id}`}>
                <Receipt className="mr-2 h-4 w-4" />
                Nouvelle facture
              </Link>
            </Button>
            <Button type="button" size="sm" asChild>
              <Link href={`/dashboard/sales/payments/new?project=${project.id}`}>
                Encaisser
              </Link>
            </Button>
          </span>
        </div>

        <TabsContent value="quotes">
          <Card>
            <CardContent className="pt-6">
              {quotes.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Aucun devis dans ce projet — le budget se construit avec les devis.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>N° Devis</TableHead>
                      <TableHead>Titre</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Total TTC</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quotes.map((quote) => (
                      <TableRow key={quote.id}>
                        <TableCell className="font-medium">DEV-{quote.quote_number}</TableCell>
                        <TableCell className="max-w-48">
                          {quote.title ? (
                            <span className="block truncate" title={quote.title}>
                              {quote.title}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>{formatDate(quote.date)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(quote.total_ttc)}</TableCell>
                        <TableCell>
                          <StatusBadge tone={statusToneOf(quote.status)}>
                            {quote.status.toLowerCase()}
                          </StatusBadge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              title="Voir la fiche"
                              onClick={() => openSheet({ kind: "quote", id: quote.id })}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              title="Créer le bon de livraison depuis ce devis"
                              onClick={() => convertQuoteToDeliveryNote(quote.id)}
                            >
                              <FileBox className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="delivery">
          <Card>
            <CardContent className="pt-6">
              {deliveryNotes.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Aucun bon de livraison — les livraisons consomment le budget (devis) du projet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>N° BL</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Total TTC</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Facturé</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveryNotes.map((note) => (
                      <TableRow key={note.id}>
                        <TableCell className="font-medium">BL-{note.delivery_note_number}</TableCell>
                        <TableCell>{formatDate(note.date)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(note.total_ttc)}</TableCell>
                        <TableCell>
                          <StatusBadge tone={statusToneOf(note.status)}>
                            {note.status.toLowerCase()}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>{note.invoiced ? "Oui" : "—"}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            title="Voir la fiche"
                            onClick={() => openSheet({ kind: "delivery_note", id: note.id })}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardContent className="pt-6">
              {invoices.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Aucune facture — facturez les livraisons du projet ou saisissez une facture manuelle.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>N° Facture</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Total TTC</TableHead>
                      <TableHead className="text-right">Payé</TableHead>
                      <TableHead className="text-right">Reste</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => {
                      const balance = Math.max(0, Number(invoice.total_ttc) - Number(invoice.amount_paid))
                      return (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">FA-{invoice.invoice_number}</TableCell>
                          <TableCell>{formatDate(invoice.date)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(invoice.total_ttc)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(invoice.amount_paid)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(balance)}</TableCell>
                          <TableCell>
                            <StatusBadge tone={statusToneOf(invoice.status)}>
                              {invoice.status.toLowerCase()}
                            </StatusBadge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              title="Voir la fiche"
                              onClick={() => openSheet({ kind: "invoice", id: invoice.id })}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardContent className="pt-6">
              {payments.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Aucun paiement encaissé pour ce projet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>N° Paiement</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Mode</TableHead>
                      <TableHead>Facture(s)</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">PA-{payment.payment_number}</TableCell>
                        <TableCell>{formatDate(payment.created_at)}</TableCell>
                        <TableCell>{payment.method.toUpperCase()}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          FA-{payment.invoice_number}
                          {(payment.invoice_count ?? 0) > 1 ? ` (+${payment.invoice_count - 1})` : ""}
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(payment.amount)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            title="Voir la fiche"
                            onClick={() => openSheet({ kind: "payment", id: payment.id })}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifier le projet</DialogTitle>
            <DialogDescription>Mettez à jour le titre, la description et les dates.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-project-title">Titre du projet</Label>
              <Input
                id="edit-project-title"
                value={editForm.title}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-project-description">Description</Label>
              <Textarea
                id="edit-project-description"
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date de début</Label>
                <DatePicker date={editStart} setDate={setEditStart} />
              </div>
              <div className="space-y-2">
                <Label>Échéance</Label>
                <DatePicker date={editDue} setDate={setEditDue} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleEditSave} disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le projet ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le projet « {project.title} » n&apos;est pas rattaché à des documents et sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              disabled={saving}
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
            >
              {saving ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProjectDocumentSheet
        projectId={project.id}
        docRef={sheetDoc}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  )
}
