import type { DocType } from "@/lib/document-templates"
import { buildPrintData, type PrintDocumentData } from "@/lib/document-print-data"

/**
 * Realistic synthetic rows powering the builder's live preview. Kept in
 * code (not the DB) so the preview is deterministic and works on a fresh
 * install; company fields mirror the /api/settings?category=company shape.
 */

export const SAMPLE_COMPANY = {
  companyName: "STE ATLAS IRRIGATION",
  sub_title: "Vente et Installation des Equipements d'Irrigation",
  address: "DR OURTI ESSAFA BIOUGRA OUAD ESSAFA",
  phone: "+212 5 28 00 00 00",
  email: "contact@atlas-irrigation.ma",
  taxId: "003666796000043",
  rc: "000255",
  patente: "48846826",
  rib: "011 780 0000123456789 01",
  bank: "BANQUE POPULAIRE",
  city: "BIOUGRA",
  logo_url: "",
}

const INVOICE_ITEMS = [
  {
    id: 1,
    product_id: 1,
    product_name: "Kit goutte à goutte 16mm (100m)",
    ref: "KIT-GG16",
    qty: 12,
    price: 650,
    total: 7800,
    tax_rate: 20,
  },
  {
    id: 2,
    product_id: 2,
    product_name: "Pompe immergée 3HP 230V",
    ref: "PM-3HP",
    qty: 2,
    price: 3400,
    total: 6800,
    tax_rate: 20,
  },
  {
    id: 3,
    product_id: 3,
    product_name: "Tuyau HDPE 32mm",
    ref: "TU-HDPE32",
    qty: 40,
    price: 30,
    total: 1200,
    tax_rate: 20,
    source_doc: "BL N° 00412 du 12/12/2026",
  },
]

function purchaseItems(amountFactor = 1) {
  return [
    {
      id: 11,
      product_id: 21,
      product_name: "Emetteurs 4L/h (lot de 100)",
      ref: "EM-4L",
      qty: 20,
      price: 180 * amountFactor,
      total: 3600 * amountFactor,
      tax_rate: 20,
    },
    {
      id: 12,
      product_id: 22,
      product_name: "Raccord rapide 32mm (lot de 50)",
      ref: "RA-32",
      qty: 10,
      price: 240 * amountFactor,
      total: 2400 * amountFactor,
      tax_rate: 20,
    },
  ]
}

const CUSTOMER = {
  customer_code: "34210001",
  customer_name: "FERME EL OUED S.A.R.L.",
  customer_address: "DOUAR OUAD ESSAFA, BIOUGRA",
  customer_phone: "06.61.24.99.63",
  customer_email: "contact@ferme-eloued.ma",
  customer_ice: "001789456000023",
}

const SUPPLIER = {
  supplier_name: "AGRO SUP MAROC",
  supplier_address: "ROUTE DE CASABLANCA, KM 9",
  supplier_phone: "05.22.00.00.00",
  supplier_email: "commercial@agrosup.ma",
}

const SALES_INVOICE_ROW = {
  ...CUSTOMER,
  invoice_number: 4217,
  date: "2026-12-15T10:30:00",
  created_at: "2026-12-15T10:30:00",
  total_ht: 15800,
  total_ttc: 18960,
  amount_paid: 18960,
  notes: "Merci de régler le solde avant la fin du mois.",
  items: INVOICE_ITEMS,
  // Settled by cheque, as the règlement box of the print shows.
  payments: [
    {
      amount: 18960,
      method: "cheque",
      notes: "N° 0048217",
      cheque_date: "2026-12-13",
      created_at: "2026-12-13T10:00:00",
    },
  ],
}

const SALE_DN_ROW = {
  ...CUSTOMER,
  delivery_note_number: 412,
  created_at: "2026-12-12T09:15:00",
  total_ht: 15800,
  total_ttc: 18960,
  notes: "Livraison 1/2.",
  items: INVOICE_ITEMS,
}

const SALE_QUOTE_ROW = {
  ...CUSTOMER,
  quote_number: 108,
  created_at: "2026-12-18T14:00:00",
  total_ht: 4200,
  total_ttc: 5040,
  notes: "Devis valable 30 jours.",
  items: [
    INVOICE_ITEMS[0],
    { ...INVOICE_ITEMS[2], qty: 20, total: 600 },
  ],
}

const PURCHASE_ORDER_ROW = {
  ...SUPPLIER,
  order_number: 77,
  created_at: "2026-12-10T11:20:00",
  total_ht: 6000,
  total_ttc: 7200,
  notes: "Réf. bon de commande 2026-OS-041.",
  products: purchaseItems(),
}

const PURCHASE_INVOICE_ROW = {
  ...SUPPLIER,
  invoice_number: 519,
  created_at: "2026-12-14T16:45:00",
  total_ht: 6000,
  total_ttc: 7200,
  notes: "Facture d'achat décembre.",
  products: purchaseItems(),
  payments: [
    {
      amount: 3600,
      payment_method: "bank",
      cheque_date: null,
      created_at: "2026-12-14T17:30:00",
    },
  ],
}

const PURCHASE_DN_ROW = {
  ...SUPPLIER,
  delivery_note_number: 310,
  created_at: "2026-12-13T08:00:00",
  total_ht: 6000,
  total_ttc: 7200,
  notes: "Réception entrepôt principal.",
  products: purchaseItems(),
}

const SALE_PAYMENT_ROW = {
  id: "f0e5b7a2-4c41-4f8e-9d3a-6f6b4f2e7c11",
  payment_number: 1204,
  amount: 5000,
  created_at: "2026-12-16T15:10:00",
  method: "cheque",
  cheque_date: "2026-12-25",
  claiming_date: "2027-01-05",
  cheque_status: "pending",
  notes: "Chèque n° 2314589 CPM.",
  customer_name: CUSTOMER.customer_name,
  customer_email: CUSTOMER.customer_email,
  allocations: [
    {
      invoice_id: 1,
      invoice_number: 4217,
      invoice_total: 18960,
      invoice_paid: 5000,
      amount: 5000,
    },
  ],
}

const PURCHASE_PAYMENT_ROW = {
  id: "d2c4a6f8-1e35-4a8b-8d7c-2a9f4b6e1c22",
  payment_number: 208,
  amount: 3600,
  created_at: "2026-12-14T17:30:00",
  method: "bank",
  cheque_date: null,
  claiming_date: null,
  cheque_status: null,
  notes: null,
  supplier_name: SUPPLIER.supplier_name,
  supplier_email: SUPPLIER.supplier_email,
  allocations: [
    {
      invoice_id: 2,
      invoice_number: 519,
      invoice_total: 7200,
      invoice_paid: 3600,
      amount: 3600,
    },
  ],
}

const ROWS: Record<DocType, Record<string, unknown>> = {
  sales_invoice: SALES_INVOICE_ROW,
  sales_quote: SALE_QUOTE_ROW,
  sales_delivery_note: SALE_DN_ROW,
  purchase_invoice: PURCHASE_INVOICE_ROW,
  purchase_order: PURCHASE_ORDER_ROW,
  purchase_delivery_note: PURCHASE_DN_ROW,
  sales_payment_receipt: SALE_PAYMENT_ROW,
  purchase_payment_receipt: PURCHASE_PAYMENT_ROW,
}

/**
 * Print data for the preview canvas, built exactly like the real pages.
 * `companySettings` is the /api/settings?category=company payload of the
 * signed-in user: merged over the sample company so the preview shows the
 * real logo, name and legal identity — while document rows stay synthetic.
 */
export function samplePrintData(
  docType: DocType,
  companySettings?: unknown,
): PrintDocumentData {
  const company =
    companySettings && typeof companySettings === "object"
      ? { ...SAMPLE_COMPANY, ...(companySettings as Record<string, unknown>) }
      : SAMPLE_COMPANY
  return buildPrintData({ docType, row: ROWS[docType] } as never, company, "MOHAMED")
}
