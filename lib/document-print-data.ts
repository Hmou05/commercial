import type { DocType } from "@/lib/document-templates"
import { docTypeLabel, isReceipt, partyLabel } from "@/lib/document-templates"
import { mergeDocumentItems } from "@/lib/document-utils"
import { formatProductCode } from "@/components/documents/document-line-items"

/**
 * Normalizes any printable document row into the single shape the print
 * blocks consume. This is display shaping only: totals arrive already
 * computed by the server (triggers / server actions) and are never
 * recalculated here beyond the legacy HT fallback the old print pages used.
 */

export interface CompanyPrintInfo {
  name: string
  subtitle: string
  address: string
  city: string
  phone: string
  email: string
  ice: string
  rc: string
  patente: string
  rib: string
  bank: string
  logo_url: string
}

export interface PrintItem {
  id: string
  product_id: string | null
  product_name: string
  ref?: string
  qty: number
  price: number
  total: number
  tax_rate?: number
  source_doc?: string
}

export interface PrintParty {
  name: string
  code?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  ice?: string | null
}

export interface PaymentAllocation {
  invoice_id: string
  invoice_number: number | string
  invoice_total: number
  invoice_paid: number
  amount: number
}

export interface PrintPaymentInfo {
  amount: number
  method: string
  methodLabel: string
  chequeDate: string | null
  claimingDate: string | null
  chequeStatus: string | null
  notes: string | null
  allocations: PaymentAllocation[]
  /** Invoice label prefix used on the receipt (FA/FI). */
  invoicePrefix: string
}

/**
 * One payment allocated to an invoice, as shown in the "Règlement" box of
 * the invoice print. `reference` carries the cheque/LCN number when the
 * payment notes hold it.
 */
export interface InvoicePaymentSummary {
  amount: number
  method: string
  methodLabel: string
  /** Display date: the cheque date when present, else the payment date. */
  date: string
  reference: string | null
}

export interface TaxSummaryRow {
  rate: number
  label: string
  base: number
  tax: number
}

export interface PrintDocumentData {
  docType: DocType
  typeLabel: string
  partyTitle: string
  number: string
  date: string
  dueDate: string | null
  preparedBy: string
  party: PrintParty
  items: PrintItem[]
  totalHt: number
  totalTtc: number
  notes: string | null
  company: CompanyPrintInfo
  payment?: PrintPaymentInfo
  /** Payments allocated to the document (invoices only, when loaded). */
  payments?: InvoicePaymentSummary[]
}

export function formatMoney(value: number): string {
  return Number(value ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 2 })
}

export function formatDate(value: string | number | undefined | null): string {
  if (!value) return ""
  return new Date(value).toLocaleDateString("fr-FR")
}

export function formatTime(value: string | number | undefined | null): string {
  if (!value) return ""
  return new Date(value).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
}

export function paymentMethodLabel(method: string | undefined | null): string {
  switch (method) {
    case "card":
      return "Carte Bancaire"
    case "cheque":
      return "Chèque"
    case "LCN":
      return "LCN"
    case "bank":
      return "Virement"
    default:
      return "Espèces"
  }
}

function num(value: unknown): number {
  return Number(value ?? 0) || 0
}

const two = (value: number): number => Number(value.toFixed(2))

/**
 * Groups the document items by tax rate for the "Répartition TVA" table.
 * Pure display shaping of rows the server persisted — the grand totals
 * still come from the document row, never recomputed here.
 */
export function taxSummaryRows(items: PrintItem[]): TaxSummaryRow[] {
  const map = new Map<number, TaxSummaryRow>()
  for (const item of items) {
    const rate = item.tax_rate == null ? 20 : Number(item.tax_rate) || 0
    const base = num(item.qty) * num(item.price)
    const row = map.get(rate) ?? { rate, base: 0, tax: 0, label: "" }
    row.base += base
    row.tax += (base * rate) / 100
    map.set(rate, row)
  }
  return Array.from(map.values())
    .map((row) => ({
      ...row,
      base: two(row.base),
      tax: two(row.tax),
      label: row.rate === 0 ? "Exo (0 %)" : `${Number.isInteger(row.rate) ? row.rate : two(row.rate)} %`,
    }))
    .sort((a, b) => a.rate - b.rate)
}

/** Normalizes the payments a detail page loaded on an invoice row. */
function invoicePaymentsOf(row: any): InvoicePaymentSummary[] {
  const rows: any[] = Array.isArray(row?.payments) ? row.payments : []
  return rows
    .map((p) => {
      const method = String(p.method ?? p.payment_method ?? "")
      const chequeDate = p.cheque_date ? String(p.cheque_date) : null
      const isCheque = method === "cheque" || method === "LCN"
      return {
        amount: num(p.amount),
        method,
        methodLabel: paymentMethodLabel(method),
        date: isCheque && chequeDate ? chequeDate : String(p.created_at ?? ""),
        reference: p.notes ? String(p.notes) : null,
      }
    })
    .filter((p) => p.amount > 0 || p.reference)
}

function padNumber(value: unknown, width: number): string {
  const raw = String(value ?? "")
  const digitsOnly = /^\d+$/.test(raw) ? raw.padStart(width, "0") : raw
  return digitsOnly
}

/* ------------------------------------------------------------------ */
/* Company info                                                       */
/* ------------------------------------------------------------------ */

/**
 * Maps the /api/settings?category=company payload (as fetched by the
 * detail pages) onto CompanyPrintInfo. Accepts both the settings shape
 * (companyName/sub_title/taxId) and a pre-mapped shape (name/ice).
 */
export function mapCompany(raw: any): CompanyPrintInfo {
  return {
    name: String(raw?.companyName ?? raw?.name ?? ""),
    subtitle: String(raw?.sub_title ?? raw?.subtitle ?? ""),
    address: String(raw?.address ?? ""),
    city: String(raw?.city ?? ""),
    phone: String(raw?.phone ?? ""),
    email: String(raw?.email ?? ""),
    ice: String(raw?.taxId ?? raw?.ice ?? ""),
    rc: String(raw?.rc ?? ""),
    patente: String(raw?.patente ?? ""),
    rib: String(raw?.rib ?? ""),
    bank: String(raw?.bank ?? ""),
    logo_url: String(raw?.logo_url ?? ""),
  }
}

/* ------------------------------------------------------------------ */
/* buildPrintData                                                     */
/* ------------------------------------------------------------------ */

type PrintDataTypeMap =
  | { docType: "sales_invoice"; row: any }
  | { docType: "sales_quote"; row: any }
  | { docType: "sales_delivery_note"; row: any }
  | { docType: "purchase_invoice"; row: any }
  | { docType: "purchase_order"; row: any }
  | { docType: "purchase_delivery_note"; row: any }
  | { docType: "sales_payment_receipt"; row: any }
  | { docType: "purchase_payment_receipt"; row: any }

/**
 * Turns one document row + company info + author into the print shape.
 * `row` is the enriched row the detail server page already loads
 * (party fields flattened, items/products array attached).
 */
export function buildPrintData(
  type: PrintDataTypeMap,
  companyRaw: any,
  preparedBy?: string | null,
): PrintDocumentData {
  const { docType, row } = type
  const company = mapCompany(companyRaw)
  const label = docTypeLabel(docType)
  const itemKey = docType.startsWith("purchase") ? "products" : "items"
  const rawItems: any[] = (row?.[itemKey] ?? row?.items ?? []).map((item: any) => ({
    ...item,
    // Réf column: the product's short code from its uuid id (sample rows may
    // carry a nicer ref already).
    ref: item.ref ?? (item.product_id ? formatProductCode(String(item.product_id)) : ""),
  }))

  if (isReceipt(docType)) {
    const sales = docType === "sales_payment_receipt"
    const amount = num(row?.amount)
    return {
      docType,
      typeLabel: label,
      partyTitle: sales ? "CLIENT" : "FOURNISSEUR",
      // Receipt number: the payment's own sequence number (backfilled for
      // legacy rows), NOT the uuid id.
      number: padNumber(row?.payment_number, 6),
      date: row?.created_at ?? "",
      dueDate: null,
      preparedBy: preparedBy ?? "",
      party: {
        name: String(sales ? row?.customer_name : row?.supplier_name ?? "") || "—",
        address: null,
        phone: null,
        email: row?.customer_email ?? row?.supplier_email ?? null,
        ice: null,
        code: null,
      },
      items: [],
      totalHt: amount,
      totalTtc: amount,
      notes: row?.notes ?? null,
      company,
      payment: {
        amount,
        method: row?.method ?? "",
        methodLabel: paymentMethodLabel(row?.method),
        chequeDate: row?.cheque_date ?? null,
        claimingDate: row?.claiming_date ?? null,
        chequeStatus: row?.cheque_status ?? null,
        notes: row?.notes ?? null,
        allocations: (row?.allocations ?? []) as PaymentAllocation[],
        invoicePrefix: sales ? "FA" : "FAP",
      },
    }
  }

  const sales = !docType.startsWith("purchase")
  const totalTtc = num(row?.total_ttc)
  // Same fallback the old print pages used for delivery notes / orders /
  // purchase invoices where total_ht can be missing.
  const totalHt = row?.total_ht != null ? num(row?.total_ht) : totalTtc / 1.2

  const dueDate =
    docType === "sales_invoice" ? (row?.due_date ?? null) : null

  return {
    docType,
    typeLabel: label,
    partyTitle: partyLabel(docType),
    number:
      docType === "sales_invoice"
        ? padNumber(row?.invoice_number, 5)
        : String(
            row?.invoice_number ??
              row?.quote_number ??
              row?.delivery_note_number ??
              row?.order_number ??
              "",
          ),
    date: docType === "sales_invoice" ? (row?.date ?? row?.created_at ?? "") : (row?.created_at ?? ""),
    dueDate: dueDate != null ? String(dueDate) : null,
    preparedBy: preparedBy ?? "",
    party: sales
      ? {
          name: String(row?.customer_name ?? "") || "—",
          code: row?.customer_code ?? null,
          address: row?.customer_address ?? null,
          phone: row?.customer_phone ?? null,
          email: row?.customer_email ?? null,
          ice: row?.customer_ice ?? null,
        }
      : {
          name: String(row?.supplier_name ?? "") || "—",
          code: row?.supplier_code ?? null,
          address: row?.supplier_address ?? null,
          phone: row?.supplier_phone ?? null,
          email: row?.supplier_email ?? null,
          ice: null,
        },
    items: mergeDocumentItems(rawItems).mergedItems as PrintItem[],
    totalHt: Number(totalHt.toFixed(2)),
    totalTtc,
    notes: row?.notes ?? null,
    company,
    payments: invoicePaymentsOf(row),
  }
}
