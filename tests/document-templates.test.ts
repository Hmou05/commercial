import { describe, expect, it } from "vitest"
import {
  PRINT_FONT_STACKS,
  defaultTemplateSpec,
  getBlockDef,
  minimalTemplateSpec,
  parseTemplateSpec,
  docTypeLabel,
  validateTemplateSpec,
  type TemplateSpec,
} from "@/lib/document-templates"

describe("parseTemplateSpec", () => {
  it("parses the prototype shape (bare array of block ids) with defaults", () => {
    const spec = parseTemplateSpec([
      "header_logo",
      "items_table",
      "footer_legal",
    ])
    expect(spec).not.toBeNull()
    expect(spec!.blocks).toHaveLength(0 + 0 + 1) // legacy ids are dropped
    expect(spec!.blocks.map((b) => b.id)).toEqual(["items_table"])
    // Prints default to the sans stack, which resolves to Roboto first.
    expect(spec!.theme.font).toBe("sans")
    expect(spec!.theme.accent).toBe("#20603A")
    expect(spec!.theme.header).toBe("#21374A")
    expect(PRINT_FONT_STACKS.sans.startsWith("var(--font-roboto)")).toBe(true)
  })

  it("parses the persisted object shape and keeps stored options", () => {
    const raw: TemplateSpec = {
      blocks: [
        { id: "items_table", options: { variant: "simple", junkKey: true } },
        { id: "signatures", options: { label1: "Remarque" } },
      ],
      theme: { accent: "#FF0000", header: "#123456", font: "sans", marginMm: 5 },
    }
    const spec = parseTemplateSpec(raw)
    expect(spec).not.toBeNull()
    expect(spec!.blocks[0].options).toEqual({
      variant: "simple",
      showRef: true,
      showUnitPriceTtc: true,
      showTaxRate: true,
      groupBySourceDoc: true,
      fillerRows: 15,
    })
    expect(spec!.blocks[1].options.label2).toBe("Signature Magasinier")
    expect(spec!.theme.accent).toBe("#FF0000")
  })

  it("merges a partial theme over the defaults", () => {
    const spec = parseTemplateSpec({
      blocks: [{ id: "totals", options: {} }],
      theme: { font: "sans" },
    })
    expect(spec!.theme.font).toBe("sans")
    expect(spec!.theme.accent).toBe("#20603A")
  })

  it("drops unknown block ids and returns null when nothing usable remains", () => {
    expect(parseTemplateSpec([])).toBeNull()
    expect(parseTemplateSpec(["nope", "also-nope"])).toBeNull()
    expect(parseTemplateSpec("not json at all")).toBeNull()
    expect(parseTemplateSpec(null)).toBeNull()
  })

  it("drops unknown option keys (drift protection)", () => {
    const spec = parseTemplateSpec({
      blocks: [{ id: "totals", options: { variant: "simple", removed: 1 } }],
      theme: { accent: "#008A45", font: "serif", marginMm: 10 },
    })
    expect(spec!.blocks[0].options).toEqual({ variant: "simple" })
  })
})

describe("validateTemplateSpec", () => {
  it("accepts a valid spec", () => {
    const spec = defaultTemplateSpec("sales_invoice")
    const result = validateTemplateSpec(spec)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.spec.blocks.length).toBeGreaterThan(0)
  })

  it("rejects a bad accent color, unknown blocks and out-of-range margins", () => {
    const badColor: unknown = {
      blocks: [{ id: "totals", options: {} }],
      theme: { accent: "green", font: "serif", marginMm: 10 },
    }
    expect(validateTemplateSpec(badColor).ok).toBe(false)

    const unknownBlock: unknown = {
      blocks: [{ id: "nope", options: {} }],
      theme: { accent: "#008A45", font: "serif", marginMm: 10 },
    }
    expect(validateTemplateSpec(unknownBlock).ok).toBe(false)

    const badMargin: unknown = {
      blocks: [{ id: "totals", options: {} }],
      theme: { accent: "#008A45", font: "serif", marginMm: 999 },
    }
    expect(validateTemplateSpec(badMargin).ok).toBe(false)
  })
})

describe("default specs", () => {
  it("sales invoice classic closes with the TVA/règlement row, not signatures", () => {
    const spec = defaultTemplateSpec("sales_invoice")
    const info = spec.blocks.find((b) => b.id === "info_boxes")
    expect(info?.options.showYearSuffix).toBe(true)
    expect(info?.options.showPreparedBy).toBe(false)
    expect(info?.options.showPage).toBe(true)
    expect(spec.blocks.find((b) => b.id === "signatures")).toBeUndefined()
    expect(spec.blocks.find((b) => b.id === "document_summary")).toBeDefined()
    // Facture wording takes the feminine agreement.
    expect(spec.blocks.find((b) => b.id === "amount_words")?.options.labelPattern).toContain(
      "Arrêtée la présente {type}",
    )
  })

  it("purchase invoice mirrors the invoice composition, quotes keep signatures", () => {
    expect(defaultTemplateSpec("purchase_invoice").blocks.find((b) => b.id === "document_summary")).toBeDefined()
    expect(defaultTemplateSpec("sales_quote").blocks.find((b) => b.id === "signatures")).toBeDefined()
    expect(defaultTemplateSpec("sales_quote").blocks.find((b) => b.id === "document_summary")).toBeUndefined()
  })

  it("receipts get receipt blocks and supplier wording on purchase", () => {
    const receipt = defaultTemplateSpec("sales_payment_receipt")
    expect(receipt.blocks.some((b) => b.id === "payment_details")).toBe(true)
    expect(receipt.blocks.some((b) => b.id === "items_table")).toBe(false)
    expect(receipt.blocks.find((b) => b.id === "signatures")?.options.label1).toBe("Le Client")

    const purchaseReceipt = defaultTemplateSpec("purchase_payment_receipt")
    expect(purchaseReceipt.blocks.find((b) => b.id === "signatures")?.options.label1).toBe("Le Fournisseur")
  })

  it("minimal starter drops items_table for receipts and uses one total", () => {
    const doc = minimalTemplateSpec("sales_quote")
    expect(doc.blocks.some((b) => b.id === "totals")).toBe(true)

    const receipt = minimalTemplateSpec("purchase_payment_receipt")
    expect(receipt.blocks.some((b) => b.id === "items_table")).toBe(false)
    expect(receipt.blocks.some((b) => b.id === "totals")).toBe(false)
    expect(receipt.blocks.some((b) => b.id === "payment_details")).toBe(true)
  })

  it("registry exposes builder fields for every default option key", () => {
    const spec = defaultTemplateSpec("purchase_order")
    for (const block of spec.blocks) {
      const def = getBlockDef(block.id)!
      for (const key of Object.keys(block.options)) {
        expect(def.fields.some((f) => f.key === key), `${block.id}.${key}`).toBe(true)
      }
    }
  })

  it("labels the document types in French", () => {
    expect(docTypeLabel("sales_invoice")).toBe("FACTURE")
    expect(docTypeLabel("sales_quote")).toBe("DEVIS")
    expect(docTypeLabel("purchase_order")).toBe("BON DE COMMANDE")
    expect(docTypeLabel("purchase_delivery_note")).toBe("BON DE LIVRAISON")
    expect(docTypeLabel("sales_payment_receipt")).toBe("REÇU DE PAIEMENT")
  })
})
