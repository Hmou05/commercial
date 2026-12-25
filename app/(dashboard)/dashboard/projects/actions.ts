"use server"

import { getDb } from "@/lib/drizzle"
import { customerProjects } from "@/drizzle/schema"
import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import type { ProjectStatus } from "@/lib/types"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const PROJECT_STATUSES: ProjectStatus[] = ["active", "completed", "cancelled"]

function isProjectStatus(value: string): value is ProjectStatus {
  return PROJECT_STATUSES.includes(value as ProjectStatus)
}

export interface ProjectWriteResult {
  success: boolean
  error?: string
  id?: string
}

export async function createProject(data: {
  customer_id: string
  title: string
  description?: string
  start_date?: string | null
  due_date?: string | null
  status?: string
}): Promise<ProjectWriteResult> {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  const title = (data.title ?? "").trim()
  if (!title) return { success: false, error: "Le titre du projet est requis." }
  if (!UUID_RE.test(data.customer_id ?? "")) {
    return { success: false, error: "Client invalide." }
  }
  if (data.status !== undefined && !isProjectStatus(data.status)) {
    return { success: false, error: "Statut invalide." }
  }

  try {
    const [row] = await getDb()
      .insert(customerProjects)
      .values({
        customerId: data.customer_id,
        title,
        description: data.description?.trim() || null,
        startDate: data.start_date || null,
        dueDate: data.due_date || null,
        status: isProjectStatus(data.status ?? "") ? (data.status as ProjectStatus) : "active",
        createdBy: session.id,
      })
      .returning({ id: customerProjects.id })

    revalidatePath("/dashboard/projects")
    return { success: true, id: row.id }
  } catch (error: any) {
    console.error("Create project error:", error)
    return { success: false, error: error.message || "Échec de la création du projet." }
  }
}

export async function updateProject(
  id: string,
  data: { title: string; description?: string | null; start_date?: string | null; due_date?: string | null },
): Promise<ProjectWriteResult> {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  const title = (data.title ?? "").trim()
  if (!title) return { success: false, error: "Le titre du projet est requis." }
  if (!UUID_RE.test(id)) return { success: false, error: "Projet invalide." }

  try {
    await getDb()
      .update(customerProjects)
      .set({
        title,
        description: data.description?.trim() || null,
        startDate: data.start_date || null,
        dueDate: data.due_date || null,
        updatedBy: session.id,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(customerProjects.id, id))

    revalidatePath("/dashboard/projects")
    revalidatePath(`/dashboard/projects/${id}`)
    return { success: true, id }
  } catch (error: any) {
    console.error("Update project error:", error)
    return { success: false, error: error.message || "Échec de la mise à jour du projet." }
  }
}

export async function setProjectStatus(id: string, status: string): Promise<ProjectWriteResult> {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  if (!UUID_RE.test(id)) return { success: false, error: "Projet invalide." }
  if (!isProjectStatus(status)) return { success: false, error: "Statut invalide." }

  try {
    await getDb()
      .update(customerProjects)
      .set({ status, updatedBy: session.id, updatedAt: new Date().toISOString() })
      .where(eq(customerProjects.id, id))

    revalidatePath("/dashboard/projects")
    revalidatePath(`/dashboard/projects/${id}`)
    return { success: true, id }
  } catch (error: any) {
    console.error("Set project status error:", error)
    return { success: false, error: error.message || "Échec du changement de statut." }
  }
}

export interface ProjectDeleteResult extends ProjectWriteResult {
  dependent_counts?: { quotes: number; delivery_notes: number; invoices: number }
}

// A project with attached documents cannot be deleted: the documents carry
// money history (quotes, deliveries, invoices, payments). Detach manually or
// archive by setting the status to 'annulé' instead.
export async function deleteProject(id: string): Promise<ProjectDeleteResult> {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  if (!UUID_RE.test(id)) return { success: false, error: "Projet invalide." }

  try {
    const counts = await queryOne<{ quotes: string; dn: string; inv: string }>(
      `
      SELECT
        (SELECT COUNT(*) FROM quotes WHERE project_id = $1) AS quotes,
        (SELECT COUNT(*) FROM sales_delivery_notes WHERE project_id = $1) AS dn,
        (SELECT COUNT(*) FROM sales_invoices WHERE project_id = $1) AS inv
      `,
      [id],
    )
    const dependent = {
      quotes: Number(counts?.quotes ?? 0),
      delivery_notes: Number(counts?.dn ?? 0),
      invoices: Number(counts?.inv ?? 0),
    }
    const total = dependent.quotes + dependent.delivery_notes + dependent.invoices
    if (total > 0) {
      return {
        success: false,
        error: `Impossible de supprimer le projet : ${total} document(s) y sont rattachés. Choisissez le statut « annulé » pour l'archiver.`,
        dependent_counts: dependent,
      }
    }

    await getDb().delete(customerProjects).where(eq(customerProjects.id, id))

    revalidatePath("/dashboard/projects")
    return { success: true, id }
  } catch (error: any) {
    console.error("Delete project error:", error)
    return { success: false, error: error.message || "Échec de la suppression du projet." }
  }
}

// ── Document sheet (project workspace) ────────────────────────────────────
// Documents under a project open in a side sheet; this action fetches the
// one document's detail on demand.

export type ProjectDocumentRef = {
  kind: "quote" | "delivery_note" | "invoice" | "payment"
  id: string
}

export interface ProjectDocItem {
  product_name: string
  qty: number
  price: number
  // quote/delivery-note item totals are TTC; invoice item totals are HT
  // (convention per the createInvoiceFromDeliveryNote copy path).
  total: number
}

export interface ProjectDocQuote {
  kind: "quote"
  id: string
  number: number
  title: string | null
  date: string
  status: string
  total_ht: number
  total_ttc: number
  customer_name: string
  items: ProjectDocItem[]
}

export interface ProjectDocDeliveryNote {
  kind: "delivery_note"
  id: string
  number: number
  date: string
  status: string
  invoiced: boolean
  warehouse_name: string | null
  notes: string | null
  total_ht: number
  tva: number
  total_ttc: number
  customer_name: string
  items: ProjectDocItem[]
}

export interface ProjectDocInvoice {
  kind: "invoice"
  id: string
  number: number
  date: string
  due_date: string | null
  status: string
  total_ht: number
  total_tva: number
  total_ttc: number
  amount_paid: number
  customer_name: string
  items: ProjectDocItem[]
}

export interface ProjectDocPayment {
  kind: "payment"
  id: string
  number: number
  amount: number
  method: string
  created_at: string
  notes: string | null
  cheque_date: string | null
  claiming_date: string | null
  cheque_status: string | null
  allocations: Array<{ invoice_number: number; date: string; amount: number }>
}

export type ProjectDocumentData =
  | ProjectDocQuote
  | ProjectDocDeliveryNote
  | ProjectDocInvoice
  | ProjectDocPayment

export interface ProjectDocumentResult {
  success: boolean
  error?: string
  data?: ProjectDocumentData
}

export async function getProjectDocumentDetail(ref: ProjectDocumentRef): Promise<ProjectDocumentResult> {
  const session = await getSession()
  if (!session) return { success: false, error: "Unauthorized" }

  if (!["quote", "delivery_note", "invoice", "payment"].includes(ref.kind) || !UUID_RE.test(ref.id)) {
    return { success: false, error: "Document invalide." }
  }

  try {
    if (ref.kind === "quote") {
      const doc = await queryOne<Omit<ProjectDocQuote, "kind">>(
        `
        SELECT q.id, q.quote_number AS number, q.title, q.date, q.status, q.total_ht, q.total_ttc,
               c.name AS customer_name
        FROM quotes q
        JOIN customers c ON c.id = q.customer_id
        WHERE q.id = $1
      `,
        [ref.id],
      )
      if (!doc) return { success: false, error: "Devis introuvable." }
      const items = await query<ProjectDocItem>(
        `
        SELECT COALESCE(p.name, 'Produit supprimé') AS product_name, qi.qty, qi.price, qi.total
        FROM quote_items qi
        LEFT JOIN products p ON p.id = qi.product_id
        WHERE qi.quote_id = $1
        ORDER BY qi.order_no
      `,
        [ref.id],
      )
      return { success: true, data: { kind: "quote", ...doc, items } }
    }

    if (ref.kind === "delivery_note") {
      const doc = await queryOne<Omit<ProjectDocDeliveryNote, "kind">>(
        `
        SELECT d.id, d.delivery_note_number AS number, d.date, d.status, d.invoiced, d.notes,
               d.total_ht, d.tva, d.total_ttc,
               c.name AS customer_name, w.name AS warehouse_name
        FROM sales_delivery_notes d
        JOIN customers c ON c.id = d.customer_id
        LEFT JOIN warehouses w ON w.id = d.warehouse_id
        WHERE d.id = $1
      `,
        [ref.id],
      )
      if (!doc) return { success: false, error: "Bon de livraison introuvable." }
      const items = await query<ProjectDocItem>(
        `
        SELECT COALESCE(p.name, 'Produit supprimé') AS product_name, di.qty, di.price, di.total
        FROM sales_delivery_note_items di
        LEFT JOIN products p ON p.id = di.product_id
        WHERE di.delivery_note_id = $1
        ORDER BY di.order_no
      `,
        [ref.id],
      )
      return { success: true, data: { kind: "delivery_note", ...doc, items } }
    }

    if (ref.kind === "invoice") {
      const doc = await queryOne<Omit<ProjectDocInvoice, "kind">>(
        `
        SELECT i.id, i.invoice_number AS number, i.date, i.due_date, i.status,
               i.total_ht, i.total_tva, i.total_ttc, i.amount_paid,
               c.name AS customer_name
        FROM sales_invoices i
        JOIN customers c ON c.id = i.customer_id
        WHERE i.id = $1
      `,
        [ref.id],
      )
      if (!doc) return { success: false, error: "Facture introuvable." }
      const items = await query<ProjectDocItem>(
        `
        SELECT COALESCE(p.name, 'Produit supprimé') AS product_name, ii.qty, ii.price, ii.total
        FROM sales_invoice_items ii
        LEFT JOIN products p ON p.id = ii.product_id
        WHERE ii.invoice_id = $1
        ORDER BY ii.order_no
      `,
        [ref.id],
      )
      return { success: true, data: { kind: "invoice", ...doc, items } }
    }

    // payment
    const doc = await queryOne<Omit<ProjectDocPayment, "kind">>(
      `
      SELECT pay.id, pay.payment_number AS number, pay.amount, pay.method, pay.created_at,
             pay.notes, pay.cheque_date, pay.claiming_date, pay.cheque_status
      FROM customer_payments pay
      WHERE pay.id = $1
    `,
      [ref.id],
    )
    if (!doc) return { success: false, error: "Paiement introuvable." }
    const allocations = await query<{ invoice_number: number; date: string; amount: number }>(
      `
      SELECT si.invoice_number, si.date, a.amount
      FROM customer_payment_allocations a
      JOIN sales_invoices si ON si.id = a.invoice_id
      WHERE a.payment_id = $1
      ORDER BY si.date
    `,
      [ref.id],
    )
    return { success: true, data: { kind: "payment", ...doc, allocations } }
  } catch (error: any) {
    console.error("Project document detail error:", error)
    return { success: false, error: error.message || "Échec du chargement du document." }
  }
}
