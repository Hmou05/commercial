import type { PrintItem } from "@/lib/document-print-data"
import { formatMoney } from "@/lib/document-print-data"
import { opt, type BlockProps } from "./shared"

/** Column layout used by the table: percentage widths sum to 100. */
interface Column {
  key: string
  width: number
  align: "left" | "center" | "right"
  header: string
  cell: (item: PrintItem & { prHT: number; prTTC: number; ptTTC: number; rate: number }) => string
  bold?: boolean
  mono?: boolean
}

const centered: Column["align"] = "center"
const right: Column["align"] = "right"

function buildColumns(
  simple: boolean,
  options: Record<string, unknown>,
): Column[] {
  if (simple) {
    return [
      {
        key: "label",
        width: 58,
        align: "left",
        header: "Libelle",
        cell: (item) => item.product_name.toUpperCase(),
        bold: true,
      },
      { key: "qty", width: 12, align: centered, header: "Qut", cell: (item) => String(item.qty) },
      { key: "pu", width: 14, align: right, header: "PU", cell: (item) => formatMoney(item.prTTC) },
      {
        key: "total",
        width: 16,
        align: right,
        header: "Total",
        cell: (item) => formatMoney(item.ptTTC),
        bold: true,
      },
    ]
  }

  const wanted: Array<Column | null> = [
    opt(options, "showRef", true)
      ? { key: "ref", width: 10, align: centered, header: "Réf", cell: (item) => item.ref ?? "", mono: true }
      : null,
    {
      key: "label",
      width: 40,
      align: "left",
      header: "Libelle",
      cell: (item) => item.product_name.toUpperCase(),
      bold: true,
    },
    { key: "qty", width: 10, align: centered, header: "Qut", cell: (item) => String(item.qty) },
    { key: "puHt", width: 10, align: right, header: "PU HT", cell: (item) => formatMoney(item.prHT) },
    opt(options, "showUnitPriceTtc", true)
      ? {
          key: "puTtc",
          width: 10,
          align: right,
          header: "PU TTC",
          cell: (item) => formatMoney(item.prTTC),
        }
      : null,
    {
      key: "total",
      width: 12,
      align: right,
      header: "Total TTC",
      cell: (item) => formatMoney(item.ptTTC),
      bold: true,
    },
    opt(options, "showTaxRate", true)
      ? { key: "tva", width: 8, align: centered, header: "TVA", cell: (item) => String(item.rate) }
      : null,
  ]

  const kept = wanted.filter((c): c is Column => c !== null)
  const weightTotal = kept.reduce((sum, c) => sum + c.width, 0)
  // Rescale so the visible columns always fill the table.
  return kept.map((c) => ({ ...c, width: Math.round((c.width / weightTotal) * 100) }))
}

const alignClass: Record<Column["align"], string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
}

/** Line items table: grouping by source document, filler rows. */
export function ItemsTableBlock({ data, options }: BlockProps) {
  const simple = (opt(options, "variant", "full") as "full" | "simple") === "simple"
  const columns = buildColumns(simple, options)
  const fillerRows = Math.max(0, Number(opt(options, "fillerRows", 15)) || 0)
  const colCount = columns.length

  return (
    <div className="mb-6">
      <table className="w-full border-collapse border border-black text-[13px]">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{ width: `${col.width}%` }}
                className="border border-black py-1 px-2 font-bold uppercase text-center"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(() => {
            const rows: React.ReactNode[] = []
            let currentDoc = ""

            const items = data.items
            items.forEach((original, index) => {
              const item: PrintItem = original
              if (opt(options, "groupBySourceDoc", true) && item.source_doc && item.source_doc !== currentDoc) {
                rows.push(
                  <tr key={`header-${item.source_doc}`} className="bg-gray-50 h-7">
                    <td colSpan={colCount} className="border border-black py-1 px-4 font-black uppercase text-xs text-left">
                      {item.source_doc}
                    </td>
                  </tr>,
                )
                currentDoc = item.source_doc
              }

              const rate = item.tax_rate ?? 20
              const prHT = Number(item.price)
              const prTTC = prHT * (1 + rate / 100)
              const ptTTC = Number(item.qty) * prTTC
              const enriched = { ...item, rate, prHT, prTTC, ptTTC }

              rows.push(
                <tr key={item.id ?? index} className="h-7">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`border-x border-black py-0.5 px-2 ${alignClass[col.align]}${col.bold ? " font-black" : ""}${col.mono ? " font-mono" : ""}`}
                    >
                      {col.cell(enriched)}
                    </td>
                  ))}
                </tr>,
              )
            })

            const totalRows = rows.length
            for (let i = 0; i < Math.max(0, fillerRows - totalRows); i++) {
              rows.push(
                <tr key={`filler-${i}`} className="h-7">
                  {Array.from({ length: colCount }).map((_, c) => (
                    <td key={c} className="border-x border-black" />
                  ))}
                </tr>,
              )
            }
            return rows
          })()}
        </tbody>
      </table>
    </div>
  )
}
