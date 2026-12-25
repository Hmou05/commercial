import { z } from "zod"

/**
 * Document template engine — PURE module.
 *
 * A template is a persisted ordered list of print blocks plus a theme
 * (TemplateSpec), stored as JSON in document_templates.content_html.
 * Blocks are rendered by components/documents/print-blocks/* into the
 * print sheet (components/documents/template-document-print.tsx); the
 * spec therefore drives both window.print() and the PDF snapshot path.
 *
 * Client components (builder, print blocks) import this module, so it must
 * stay free of node/database dependencies: DB access lives in
 * lib/document-template-store.ts.
 *
 * Legacy rows may still hold what the old prototype builder stored: a
 * bare JSON array of block ids. parseTemplateSpec tolerates both shapes.
 */

export type DocType =
  | "sales_invoice"
  | "sales_quote"
  | "sales_delivery_note"
  | "purchase_invoice"
  | "purchase_order"
  | "purchase_delivery_note"
  | "sales_payment_receipt"
  | "purchase_payment_receipt"

export type BlockId =
  | "company_header"
  | "document_title"
  | "info_boxes"
  | "items_table"
  | "totals"
  | "amount_words"
  | "document_summary"
  | "payment_details"
  | "payment_bank"
  | "signatures"
  | "notes"
  | "legal_footer"

export interface TemplateTheme {
  accent: string
  /** Structural dark tone (table header, dividers, footer bar). */
  header: string
  font: "sans" | "serif"
  marginMm: number
}

/**
 * Explicit font stacks for print sheets, applied as an inline fontFamily
 * so window.print, the PDF snapshot and the builder preview all agree.
 * "sans" = Roboto first (self-hosted via next/font, --font-roboto in
 * app/layout.tsx), with the Windows-first fallbacks; "serif" is kept for
 * the classic look option.
 */
export const PRINT_FONT_STACKS: Record<TemplateTheme["font"], string> = {
  sans: 'var(--font-roboto), Roboto, "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
}

export interface TemplateBlock {
  id: BlockId
  options: Record<string, unknown>
}

export interface TemplateSpec {
  blocks: TemplateBlock[]
  theme: TemplateTheme
}

/** Builder-facing description of one configurable option. */
export interface BlockField {
  key: string
  label: string
  type: "boolean" | "text" | "number" | "select"
  choices?: Array<{ value: string; label: string }>
  placeholder?: string
}

/** Registry entry for one block (used by the builder and the renderer). */
export interface BlockDef {
  id: BlockId
  title: string
  desc: string
  docTypes: DocType[]
  fields: BlockField[]
  defaultOptions: Record<string, unknown>
}

export const DOC_TYPES: DocType[] = [
  "sales_invoice",
  "sales_quote",
  "sales_delivery_note",
  "purchase_invoice",
  "purchase_order",
  "purchase_delivery_note",
  "sales_payment_receipt",
  "purchase_payment_receipt",
]

const DOCUMENT_TYPES = DOC_TYPES.filter(
  (t) => !t.endsWith("payment_receipt"),
) as DocType[]
const RECEIPT_TYPES = DOC_TYPES.filter((t) =>
  t.endsWith("payment_receipt"),
) as DocType[]

/** French label of the document, as printed on the sheet. */
export function docTypeLabel(docType: DocType): string {
  switch (docType) {
    case "sales_invoice":
    case "purchase_invoice":
      return "FACTURE"
    case "sales_quote":
      return "DEVIS"
    case "sales_delivery_note":
    case "purchase_delivery_note":
      return "BON DE LIVRAISON"
    case "purchase_order":
      return "BON DE COMMANDE"
    case "sales_payment_receipt":
    case "purchase_payment_receipt":
      return "REÇU DE PAIEMENT"
  }
}

/** Wording of the party block ("Client" vs "Fournisseur"). */
export function partyLabel(docType: DocType): string {
  return docType.startsWith("purchase")
    ? "FOURNISSEUR"
    : "CLIENT"
}

export function isReceipt(docType: DocType): boolean {
  return docType.endsWith("payment_receipt")
}

const BLOCKS: BlockDef[] = [
  {
    id: "company_header",
    title: "En-tête société",
    desc: "Logo, dénomination sociale et sous-titre (activité).",
    docTypes: DOC_TYPES,
    fields: [
      { key: "showLogo", label: "Afficher le logo", type: "boolean" },
      { key: "showSubtitle", label: "Afficher le sous-titre", type: "boolean" },
      { key: "showDivider", label: "Trait de séparation", type: "boolean" },
      {
        key: "alignment",
        label: "Alignement",
        type: "select",
        choices: [
          { value: "center", label: "Centré" },
          { value: "left", label: "À gauche" },
        ],
      },
    ],
    defaultOptions: {
      showLogo: true,
      showSubtitle: true,
      showDivider: true,
      alignment: "center",
    },
  },
  {
    id: "document_title",
    title: "Titre du document",
    desc: "Grand titre (FACTURE…), n° et date, hors encadré.",
    docTypes: DOC_TYPES,
    fields: [
      { key: "showNumber", label: "Afficher le n°", type: "boolean" },
      { key: "showDate", label: "Afficher la date", type: "boolean" },
      { key: "showTime", label: "Afficher l'heure", type: "boolean" },
      { key: "showYearSuffix", label: "Suffixe année (/2025)", type: "boolean" },
    ],
    defaultOptions: {
      showNumber: true,
      showDate: true,
      showTime: false,
      showYearSuffix: false,
    },
  },
  {
    id: "info_boxes",
    title: "Encadrés info & client",
    desc: "Deux encadrés : n°/date du document et coordonnées du tiers.",
    docTypes: DOC_TYPES,
    fields: [
      { key: "showDocumentBox", label: "Encadré document", type: "boolean" },
      { key: "showPartnerBox", label: "Encadré client", type: "boolean" },
      { key: "showTime", label: "Heure (encadré document)", type: "boolean" },
      { key: "showPage", label: "Ligne Page (1/1)", type: "boolean" },
      { key: "showDueDate", label: "Date d'échéance", type: "boolean" },
      { key: "showPreparedBy", label: "Établi par", type: "boolean" },
      { key: "showYearSuffix", label: "Suffixe année (/2025)", type: "boolean" },
      { key: "showPartnerCode", label: "Code du client", type: "boolean" },
      { key: "showPartnerAddress", label: "Adresse du client", type: "boolean" },
      { key: "showPartnerPhone", label: "Téléphone du client", type: "boolean" },
      { key: "showPartnerEmail", label: "E-mail du client", type: "boolean" },
      { key: "showPartnerIce", label: "ICE du client", type: "boolean" },
    ],
    defaultOptions: {
      showDocumentBox: true,
      showPartnerBox: true,
      showTime: false,
      showPage: true,
      showDueDate: false,
      showPreparedBy: false,
      showYearSuffix: false,
      showPartnerCode: true,
      showPartnerAddress: true,
      showPartnerPhone: true,
      showPartnerEmail: false,
      showPartnerIce: false,
    },
  },
  {
    id: "items_table",
    title: "Tableau des lignes",
    desc: "Lignes du document : désignation, Qté, PU, Total, TVA…",
    docTypes: DOCUMENT_TYPES,
    fields: [
      {
        key: "variant",
        label: "Colonnes",
        type: "select",
        choices: [
          { value: "full", label: "Standard (HT/TVA)" },
          { value: "simple", label: "Simple (total TTC)" },
        ],
      },
      { key: "showRef", label: "Colonne Réf", type: "boolean" },
      { key: "showUnitPriceTtc", label: "Colonne PU TTC", type: "boolean" },
      { key: "showTaxRate", label: "Colonne TVA", type: "boolean" },
      { key: "groupBySourceDoc", label: "Grouper par document source", type: "boolean" },
      { key: "fillerRows", label: "Lignes vides (min)", type: "number" },
    ],
    defaultOptions: {
      variant: "full",
      showRef: true,
      showUnitPriceTtc: true,
      showTaxRate: true,
      groupBySourceDoc: true,
      fillerRows: 15,
    },
  },
  {
    id: "totals",
    title: "Totaux",
    desc: "Barre des totaux : HT, TVA, Net à payer.",
    docTypes: DOCUMENT_TYPES,
    fields: [
      {
        key: "variant",
        label: "Affichage",
        type: "select",
        choices: [
          { value: "full", label: "Complet (HT / TVA / TTC)" },
          { value: "simple", label: "Simple (total seul)" },
        ],
      },
    ],
    defaultOptions: { variant: "full" },
  },
  {
    id: "amount_words",
    title: "Montant en lettres",
    desc: "« Arrêté … à la somme de … » (montant en toutes lettres).",
    docTypes: DOC_TYPES,
    fields: [
      {
        key: "labelPattern",
        label: "Texte d'introduction",
        type: "text",
        placeholder: "{type} = libellé du document",
      },
    ],
    defaultOptions: { labelPattern: "Arrêté le présent {type} à la somme de :" },
  },
  {
    id: "document_summary",
    title: "Synthèse TVA & règlement",
    desc: "Répartition TVA par taux, encadré règlement et remarque.",
    docTypes: DOCUMENT_TYPES,
    fields: [
      { key: "showTaxTable", label: "Répartition TVA", type: "boolean" },
      { key: "showPaymentSummary", label: "Encadré règlement", type: "boolean" },
      { key: "showRemark", label: "Encadré remarque", type: "boolean" },
      { key: "remarkText", label: "Texte remarque", type: "text", placeholder: "Laisser vide pour masquer le texte" },
    ],
    defaultOptions: {
      showTaxTable: true,
      showPaymentSummary: true,
      showRemark: true,
      remarkText:
        "Valable en votre aimable règlement.\nTout retard de paiement engendre des pénalités au taux légal en vigueur, tel que prévu par la loi 69-21 relative aux délais de paiement.",
    },
  },
  {
    id: "payment_details",
    title: "Détails du règlement",
    desc: "Montant, mode de paiement, chèque/LCN et factures concernées.",
    docTypes: RECEIPT_TYPES,
    fields: [
      { key: "showInvoiceAllocations", label: "Factures concernées", type: "boolean" },
      { key: "showInvoiceStatus", label: "État des factures", type: "boolean" },
      { key: "showChequeDetails", label: "Détails chèque / LCN", type: "boolean" },
      { key: "showNotes", label: "Notes / référence", type: "boolean" },
    ],
    defaultOptions: {
      showInvoiceAllocations: true,
      showInvoiceStatus: true,
      showChequeDetails: true,
      showNotes: true,
    },
  },
  {
    id: "payment_bank",
    title: "Coordonnées bancaires",
    desc: "Banque et RIB de la société, extraits des réglages.",
    docTypes: DOCUMENT_TYPES,
    fields: [
      { key: "onlyOnInvoice", label: "Uniquement sur les factures", type: "boolean" },
      { key: "title", label: "Titre", type: "text" },
    ],
    defaultOptions: { onlyOnInvoice: true, title: "Coordonnées bancaires" },
  },
  {
    id: "signatures",
    title: "Signatures",
    desc: "Cadres de signature / cachet en bas du document.",
    docTypes: DOC_TYPES,
    fields: [
      { key: "label1", label: "Cadre 1", type: "text" },
      { key: "label2", label: "Cadre 2", type: "text" },
      { key: "label3", label: "Cadre 3", type: "text" },
    ],
    defaultOptions: {
      label1: "Remarque",
      label2: "Signature Magasinier",
      label3: "Signature Client",
    },
  },
  {
    id: "notes",
    title: "Notes",
    desc: "Champ notes saisi sur le document.",
    docTypes: DOC_TYPES,
    fields: [{ key: "title", label: "Titre", type: "text" }],
    defaultOptions: { title: "Remarques" },
  },
  {
    id: "legal_footer",
    title: "Pied légal",
    desc: "Adresse, Tél, ICE, RC, Patente en fin de page.",
    docTypes: DOC_TYPES,
    fields: [
      { key: "showAddress", label: "Adresse", type: "boolean" },
      { key: "showPhone", label: "Téléphone", type: "boolean" },
      { key: "showIce", label: "ICE", type: "boolean" },
      { key: "showRc", label: "RC", type: "boolean" },
      { key: "showPatente", label: "Patente", type: "boolean" },
      { key: "showCity", label: "Ville", type: "boolean" },
    ],
    defaultOptions: {
      showAddress: true,
      showPhone: true,
      showIce: true,
      showRc: true,
      showPatente: true,
      showCity: false,
    },
  },
]

export function getBlockDef(id: string): BlockDef | undefined {
  return BLOCKS.find((b) => b.id === id)
}

export function blocksForDocType(docType: DocType): BlockDef[] {
  return BLOCKS.filter((b) => b.docTypes.includes(docType))
}

/* ------------------------------------------------------------------ */
/* Default specs — the current "classic" design expressed as blocks.  */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Starters for new templates                                         */
/* ------------------------------------------------------------------ */

export const DEFAULT_THEME: TemplateTheme = {
  // Prints default to the sans stack, which resolves to Roboto first.
  // Green accent + navy structural tone sampled from the reference invoice.
  accent: "#20603A",
  header: "#21374A",
  font: "sans",
  marginMm: 10,
}

export const DEFAULT_HEADER_COLOR = "#21374A"

export function defaultTemplateSpec(docType: DocType): TemplateSpec {
  const words = isReceipt(docType)
    ? { labelPattern: "Arrêté le présent reçu de paiement à la somme de :" }
    : docType.endsWith("invoice")
      ? // Facture: "la présente …" takes the feminine agreement.
        { labelPattern: "Arrêtée la présente {type} à la somme de :" }
      : { labelPattern: "Arrêté le présent {type} à la somme de :" }

  const signatures = isReceipt(docType)
    ? // Box labels per side: supplier receipts stamp "Le Fournisseur".
      { label1: docType === "purchase_payment_receipt" ? "Le Fournisseur" : "Le Client", label2: "Cachet & Signature", label3: "" }
    : {}

  if (isReceipt(docType)) {
    return {
      blocks: [
        { id: "company_header", options: { ...getBlockDef("company_header")!.defaultOptions } },
        { id: "info_boxes", options: { ...getBlockDef("info_boxes")!.defaultOptions } },
        { id: "payment_details", options: { ...getBlockDef("payment_details")!.defaultOptions } },
        { id: "amount_words", options: words },
        { id: "signatures", options: { ...getBlockDef("signatures")!.defaultOptions, ...signatures } },
        { id: "legal_footer", options: { ...getBlockDef("legal_footer")!.defaultOptions } },
      ],
      theme: { ...DEFAULT_THEME },
    }
  }

  const invoice = docType.endsWith("invoice")
  const blocks: TemplateBlock[] = [
    {
      id: "company_header",
      options: { ...getBlockDef("company_header")!.defaultOptions, ...(invoice ? { alignment: "left" } : {}) },
    },
    {
      id: "info_boxes",
      options: {
        ...getBlockDef("info_boxes")!.defaultOptions,
        // The current classic invoices print the number as NNNNN/YYYY.
        ...(invoice ? { showYearSuffix: true, showPreparedBy: false } : {}),
      },
    },
    { id: "items_table", options: { ...getBlockDef("items_table")!.defaultOptions } },
    { id: "totals", options: { ...getBlockDef("totals")!.defaultOptions } },
    { id: "amount_words", options: words },
    // Invoices close with the TVA/règlement row instead of signature boxes;
    // the other documents keep them.
    ...(invoice
      ? [{ id: "document_summary" as BlockId, options: { ...getBlockDef("document_summary")!.defaultOptions } }]
      : [
          {
            id: "signatures" as BlockId,
            options: { ...getBlockDef("signatures")!.defaultOptions, ...signatures },
          },
        ]),
    { id: "legal_footer", options: { ...getBlockDef("legal_footer")!.defaultOptions } },
  ]

  return { blocks, theme: { ...DEFAULT_THEME } }
}

/** Lean starter: big title + minimal boxes, single total. */
export function minimalTemplateSpec(docType: DocType): TemplateSpec {
  const def = (id: BlockId, options: Record<string, unknown> = {}): TemplateBlock => ({
    id,
    options: { ...getBlockDef(id)!.defaultOptions, ...options },
  })

  const receipt = isReceipt(docType)
  const blocks: TemplateBlock[] = [
    def("company_header", { alignment: "left" }),
    def("document_title", { showTime: false }),
    def("info_boxes", { showDocumentBox: false, showTime: false, showPreparedBy: false }),
    receipt
      ? def("payment_details")
      : def("items_table", { variant: "simple", fillerRows: 10 }),
    ...(receipt ? [] : [def("totals", { variant: "simple" })]),
    def("amount_words", {
      labelPattern: receipt
        ? "Arrêté le présent reçu de paiement à la somme de :"
        : "Arrêté le présent {type} à la somme de :",
    }),
    def("notes"),
    def("signatures", { label1: "Remarque", label2: "Signature", label3: "" }),
    def("legal_footer"),
  ]

  return { blocks, theme: { ...DEFAULT_THEME } }
}

/* ------------------------------------------------------------------ */
/* Validation / parsing                                               */
/* ------------------------------------------------------------------ */

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur hex invalide")

const themeSchema = z.object({
  accent: hexColor,
  // Optional: specs saved before the header color stay valid; parsing and
  // the renderers backfill DEFAULT_HEADER_COLOR.
  header: hexColor.optional(),
  font: z.enum(["sans", "serif"]),
  marginMm: z.number().min(0).max(60),
})

const blockSchema = z.object({
  id: z.string(),
  options: z.record(z.string(), z.unknown()).nullable().optional(),
})

export const templateSpecSchema = z.object({
  blocks: z.array(blockSchema).min(1),
  theme: themeSchema,
})

/**
 * Parse stored content_html into a TemplateSpec. Accepts the current shape
 * ({ blocks, theme }) and the prototype shape (bare array of block ids).
 * Unknown or removed block ids are dropped; known blocks keep persisted
 * options, defaults cover anything missing. Returns null when nothing
 * usable remains.
 */
export function parseTemplateSpec(raw: unknown): TemplateSpec | null {
  let parsed: { id: string; options?: Record<string, unknown> | null }[]
  let themeSource: unknown = undefined

  if (Array.isArray(raw)) {
    parsed = raw.filter((x): x is string => typeof x === "string").map((id) => ({ id }))
    if (parsed.length === 0) return null
  } else {
    // Lenient read path: a stored spec may carry an incomplete or partial
    // theme (older saves), so only the block list is shape-checked here.
    // validateTemplateSpec keeps the strict schema for writes.
    const result = z
      .object({ blocks: z.array(blockSchema), theme: z.unknown().optional() })
      .safeParse(raw)
    if (!result.success) return null
    parsed = result.data.blocks
    themeSource = result.data.theme
  }

  const blocks: TemplateBlock[] = []
  for (const entry of parsed) {
    const def = getBlockDef(entry.id)
    if (!def) continue
    const options = {
      ...def.defaultOptions,
      ...(typeof entry.options === "object" && entry.options !== null ? entry.options : {}),
    }
    // Drop options that are not in the registry (schema drift, renamed keys).
    for (const key of Object.keys(options)) {
      if (!def.fields.some((f) => f.key === key)) delete options[key]
    }
    blocks.push({ id: def.id, options })
  }
  if (blocks.length === 0) return null

  const theme: TemplateTheme = { ...DEFAULT_THEME }
  const source = (typeof themeSource === "object" && themeSource !== null ? themeSource : {}) as Record<string, unknown>
  if (typeof source.accent === "string" && hexColor.safeParse(source.accent).success) {
    theme.accent = source.accent
  }
  if (typeof source.header === "string" && hexColor.safeParse(source.header).success) {
    theme.header = source.header
  }
  if (source.font === "sans" || source.font === "serif") theme.font = source.font as TemplateTheme["font"]
  if (
    typeof source.marginMm === "number" &&
    Number.isFinite(source.marginMm) &&
    source.marginMm >= 0 &&
    source.marginMm <= 60
  ) {
    theme.marginMm = source.marginMm
  }

  return { blocks, theme }
}

/** Validate a spec before persisting (server actions use this). */
export function validateTemplateSpec(
  raw: unknown,
): { ok: true; spec: TemplateSpec } | { ok: false; error: string } {
  const result = templateSpecSchema.safeParse(raw)
  if (!result.success) {
    return { ok: false, error: result.error.issues.map((i) => i.message).join("; ") }
  }
  for (const block of result.data.blocks) {
    if (!getBlockDef(block.id)) return { ok: false, error: `Bloc inconnu : ${block.id}` }
  }
  return { ok: true, spec: raw as TemplateSpec }
}

/* ------------------------------------------------------------------ */
/* Persistence — lib/document-template-store.ts (server only)         */
/* ------------------------------------------------------------------ */
