"use client"

import { useMemo, useState } from "react"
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
  DialogTrigger,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { StatusBadge, statusToneOf } from "@/components/ui/status-badge"
import { EntitySearch } from "@/components/documents/entity-search"
import { DatePicker } from "@/components/ui/date-picker"
import { Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency } from "@/lib/utils"
import { createProject } from "./actions"
import type { Customer, CustomerProject } from "@/lib/types"

const STATUS_LABELS: Record<string, string> = {
  active: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
}

const STATUS_FILTERS: Array<{ key: "all" | "active" | "completed" | "cancelled"; label: string }> = [
  { key: "all", label: "Tous" },
  { key: "active", label: "En cours" },
  { key: "completed", label: "Terminés" },
  { key: "cancelled", label: "Annulés" },
]

// Consumption of the budget: delivered TTC (delivery notes) over quoted TTC
// (budget). Invoices are the billing view and do not consume the budget.
function consumption(project: CustomerProject): {
  percent: number
  overBudget: boolean
} {
  const budget = Number(project.budget_total ?? 0)
  const delivered = Number(project.delivered_total ?? 0)
  if (budget <= 0) {
    return { percent: delivered > 0 ? 100 : 0, overBudget: delivered > 0 }
  }
  return { percent: Math.min(100, Math.round((delivered / budget) * 100)), overBudget: delivered > budget }
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("fr-FR")
}

// Local calendar date as a plain YYYY-MM-DD string — the projects dates are
// DB `date` columns and picking a date must stay that date in UTC+1 too.
function toDateString(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function ProjectsClient({ projects, customers }: { projects: CustomerProject[]; customers: Customer[] }) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]["key"]>("all")
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: "",
    customerId: "",
    description: "",
  })
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined)

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return projects.filter((project) => {
      if (statusFilter !== "all" && project.status !== statusFilter) return false
      if (!query) return true
      return (
        project.title.toLowerCase().includes(query) ||
        (project.customer_name ?? "").toLowerCase().includes(query)
      )
    })
  }, [projects, searchQuery, statusFilter])

  function resetForm() {
    setForm({ title: "", customerId: "", description: "" })
    setStartDate(undefined)
    setDueDate(undefined)
  }

  async function handleCreate() {
    if (!form.title.trim()) {
      toast.error("Veuillez saisir un titre de projet")
      return
    }
    if (!form.customerId) {
      toast.error("Veuillez sélectionner un client")
      return
    }

    setSaving(true)
    try {
      const result = await createProject({
        customer_id: form.customerId,
        title: form.title,
        description: form.description,
        start_date: startDate ? toDateString(startDate) : null,
        due_date: dueDate ? toDateString(dueDate) : null,
      })
      if (result.success && result.id) {
        toast.success("Projet créé avec succès")
        setCreateOpen(false)
        resetForm()
        router.push(`/dashboard/projects/${result.id}`)
        router.refresh()
      } else {
        toast.error(result.error || "Échec de la création du projet")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs md:w-64">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un projet ou client…"
            className="pl-8"
          />
        </div>
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((filter) => (
            <Button
              key={filter.key}
              type="button"
              variant={statusFilter === filter.key ? "secondary" : "ghost"}
              size="sm"
              className="h-9 text-sm"
              onClick={() => setStatusFilter(filter.key)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
        <div className="ml-auto">
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button type="button">
                <Plus className="mr-2 h-4 w-4" />
                Nouveau projet
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Nouveau projet</DialogTitle>
                <DialogDescription>
                  Un projet regroupe les devis, livraisons et factures d&apos;un engagement client.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="project-title">Titre du projet</Label>
                  <Input
                    id="project-title"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Ex : Réseau d'irrigation ferme Sud"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Client</Label>
                  <EntitySearch
                    entities={customers}
                    value={form.customerId}
                    onSelect={(id) => setForm((f) => ({ ...f, customerId: id ?? "" }))}
                    placeholder="Sélectionner un client"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="project-description">Description (optionnel)</Label>
                  <Textarea
                    id="project-description"
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                    placeholder="Périmètre du projet…"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date de début</Label>
                    <DatePicker date={startDate} setDate={setStartDate} />
                  </div>
                  <div className="space-y-2">
                    <Label>Échéance</Label>
                    <DatePicker date={dueDate} setDate={setDueDate} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Annuler
                </Button>
                <Button type="button" onClick={handleCreate} disabled={saving}>
                  {saving ? "Création…" : "Créer le projet"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          <p>Aucun projet{searchQuery ? " ne correspond à la recherche" : " pour le moment"}.</p>
          <p>Créez un projet pour regrouper ses devis, livraisons, factures et paiements.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => {
            const usage = consumption(project)
            const budget = Number(project.budget_total ?? 0)
            const delivered = Number(project.delivered_total ?? 0)
            const paid = Number(project.paid_total ?? 0)
            return (
              <Link
                key={project.id}
                href={`/dashboard/projects/${project.id}`}
                className="group flex flex-col gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold group-hover:text-primary">{project.title}</h3>
                    <p className="truncate text-sm text-muted-foreground">{project.customer_name}</p>
                  </div>
                  <StatusBadge tone={statusToneOf(project.status)}>
                    {STATUS_LABELS[project.status] ?? project.status}
                  </StatusBadge>
                </div>

                {project.description ? (
                  <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
                ) : null}

                <div className="space-y-1.5">
                  <Progress value={usage.percent} className="h-2" />
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">
                      Livré <span className="font-medium text-foreground">{formatCurrency(delivered)}</span>
                    </span>
                    <span className={usage.overBudget ? "font-medium text-red-600" : "text-muted-foreground"}>
                      Budget <span className="font-medium text-foreground">{formatCurrency(budget)}</span>
                    </span>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
                  <span>
                    {project.quote_count ?? 0} devis · {project.delivery_note_count ?? 0} BL · {project.invoice_count ?? 0} factures
                  </span>
                  <span className="font-medium text-foreground">{formatCurrency(paid)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Période</span>
                  <span>
                    {formatDate(project.start_date)} → {formatDate(project.due_date)}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
