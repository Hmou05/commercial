import { describe, expect, it } from "vitest"
import {
  buildPrintData,
  mapCompany,
  paymentMethodLabel,
} from "@/lib/document-print-data"

const COMPANY = {
  companyName: "STE ATLAS IRRIGATION",
  sub_title: "Vente et Installation",
  address: "BIOUGRA",
  phone: "+212 5 28 00 00 00",
  taxId: "003666796000043",
  rc: "000255",
  patente: "48846826",
}

describe("mapCompany", () => {
  it("maps the settings payload shape", () => {
    const company = mapCompany(COMPANY)
    expect(company.name).toBe("STE ATLAS IRRIGATION")
    expect(company.subtitle).toBe("Vente et Installation")
    expect(company.ice).toBe("003666796000043")
  })

  it("maps the pre-mapped shape and tolerates nulls", () => {
    const company = mapCompany({ name: "A", logo_url: "data:image/png;base64,x" })
    expect(company.name).toBe("A")
    expect(company.logo_url).toBe("data:image/png;base64,x")
    expect(mapCompany(null).name).toBe("")
  })
})

describe("buildPrintData — documents", () => {
  it("pads sales invoice numbers to 5 digits", () => {
    const data = buildPrintData(
      {
        docType: "sales_invoice",
        row: {
          invoice_number: 4217,
          date: "2026-12-15T10:30:00",
          created_at: "2026-12-15T10:30:00",
          total_ht: 100,
          total_ttc: 120,
          customer_name: "FERME EL OUED",
        },
      },
      COMPANY,
      "MOHAMED",
    )
    expect(data.number).toBe("04217")
    expect(data.typeLabel).toBe("FACTURE")
    expect(data.partyTitle).toBe("CLIENT")
    expect(data.party.name).toBe("FERME EL OUED")
    expect(data.preparedBy).toBe("MOHAMED")
    expect(data.totalHt).toBe(100)
    expect(data.totalTtc).toBe(120)
  })

  it("keeps purchase wording and raw numbers", () => {
    const data = buildPrintData(
      {
        docType: "purchase_order",
        row: {
          order_number: 77,
          created_at: "2026-12-10T11:20:00",
          total_ht: 200,
          total_ttc: 240,
          supplier_name: "AGRO SUP",
          supplier_address: "ROUTE DE CASABLANCA",
        },
      },
      COMPANY,
    )
    expect(data.number).toBe("77")
    expect(data.typeLabel).toBe("BON DE COMMANDE")
    expect(data.partyTitle).toBe("FOURNISSEUR")
    expect(data.party.name).toBe("AGRO SUP")
  })

  it("falls back to TTC/1.2 for delivery notes without total_ht", () => {
    const data = buildPrintData(
      {
        docType: "sales_delivery_note",
        row: {
          delivery_note_number: 412,
          created_at: "2026-12-12T09:15:00",
          total_ttc: 120,
          customer_name: "CLIENT",
        },
      },
      COMPANY,
    )
    expect(data.totalHt).toBeCloseTo(100, 2)
    expect(data.totalTtc).toBe(120)
  })

  it("merges duplicated items by product at the same price", () => {
    const data = buildPrintData(
      {
        docType: "sales_quote",
        row: {
          quote_number: 108,
          created_at: "2026-12-18",
          total_ttc: 5040,
          customer_name: "CLIENT",
          items: [
            { id: 1, product_id: 1, product_name: "Kit", qty: 1, price: 100, total: 100 },
            { id: 2, product_id: 1, product_name: "Kit", qty: 3, price: 100, total: 300 },
          ],
        },
      },
      COMPANY,
    )
    expect(data.items).toHaveLength(1)
    expect(data.items[0].qty).toBe(4)
  })
})

describe("buildPrintData — payment receipts", () => {
  // Receipts are numbered by the payment_number sequence column; the uuid id
  // is not part of the printed receipt number.
  const paymentRow = {
    id: "f0e5b7a2-4c41-4f8e-9d3a-6f6b4f2e7c11",
    payment_number: 1204,
    amount: 5000,
    created_at: "2026-12-16T15:10:00",
    method: "cheque",
    cheque_date: "2026-12-25",
    cheque_status: "pending",
    customer_name: "FERME EL OUED",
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

  it("pads the receipt number and labels the method", () => {
    const data = buildPrintData({ docType: "sales_payment_receipt", row: paymentRow }, COMPANY)
    expect(data.number).toBe("001204")
    expect(data.typeLabel).toBe("REÇU DE PAIEMENT")
    expect(data.payment!.methodLabel).toBe("Chèque")
    expect(data.payment!.invoicePrefix).toBe("FA")
    expect(data.payment!.allocations).toHaveLength(1)
  })

  it("uses the FAP prefix on the purchase side and maps the supplier name", () => {
    const data = buildPrintData(
      {
        docType: "purchase_payment_receipt",
        row: {
          id: "d2c4a6f8-1e35-4a8b-8d7c-2a9f4b6e1c22",
          payment_number: 208,
          amount: 3600,
          created_at: "2026-12-14T17:30:00",
          supplier_name: "AGRO SUP",
          allocations: [],
        },
      },
      COMPANY,
    )
    expect(data.partyTitle).toBe("FOURNISSEUR")
    expect(data.party.name).toBe("AGRO SUP")
    expect(data.payment!.invoicePrefix).toBe("FAP")
  })

  it("labels every supported payment method", () => {
    expect(paymentMethodLabel("card")).toBe("Carte Bancaire")
    expect(paymentMethodLabel("bank")).toBe("Virement")
    expect(paymentMethodLabel(undefined)).toBe("Espèces")
  })

  it("never leaves undefined in party string fields", () => {
    const data = buildPrintData(
      { docType: "purchase_invoice", row: { invoice_number: 519, created_at: "2026-12-14", total_ttc: 100 } },
      COMPANY,
    )
    expect(data.party.name).toBe("—")
    expect(data.notes).toBeNull()
  })
})
