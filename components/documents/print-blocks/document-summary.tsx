import {
  formatDate,
  formatMoney,
  taxSummaryRows,
} from "@/lib/document-print-data"
import { headerColor, opt, type BlockProps } from "./shared"

const GRAY_BAND = "#EFF2F6"
const CELL_LINE = "#C9CDD1"

const cellBorder = { border: `1px solid ${CELL_LINE}` }

/** Répartition TVA table: Base / Montant TVA per rate, Total row bold. */
function TaxTable({ data, theme }: { data: BlockProps["data"]; theme: BlockProps["theme"] }) {
  const rows = taxSummaryRows(data.items)
  if (rows.length === 0) return null
  const navy = headerColor(theme)

  return (
    <table className="w-full border-collapse text-[12px]" style={cellBorder}>
      <thead>
        <tr>
          <th className="w-[30%]" />
          <th
            className="px-2 py-1.5 text-center font-bold whitespace-nowrap"
            style={{ ...cellBorder, backgroundColor: GRAY_BAND, color: navy }}
          >
            Base
          </th>
          <th
            className="px-2 py-1.5 text-center font-bold whitespace-nowrap"
            style={{ ...cellBorder, backgroundColor: GRAY_BAND, color: navy }}
          >
            Montant TVA
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.rate}>
            <td className="px-2 py-1" style={cellBorder}>
              {row.label}
            </td>
            <td className="px-2 py-1 text-right" style={cellBorder}>
              {formatMoney(row.base)}
            </td>
            <td className="px-2 py-1 text-right" style={cellBorder}>
              {formatMoney(row.tax)}
            </td>
          </tr>
        ))}
        <tr>
          <td className="px-2 py-1 font-bold" style={cellBorder}>
            Total
          </td>
          <td className="px-2 py-1 text-right font-bold" style={cellBorder}>
            {formatMoney(data.totalHt)}
          </td>
          <td className="px-2 py-1 text-right font-bold" style={cellBorder}>
            {formatMoney(data.totalTtc - data.totalHt)}
          </td>
        </tr>
      </tbody>
    </table>
  )
}

/** Encadré règlement: mode de paiement, référence chèque, banque, montant. */
function PaymentBox({ data, theme }: { data: BlockProps["data"]; theme: BlockProps["theme"] }) {
  const payments = data.payments ?? []
  // Invoices keep the règlement area even before any payment exists;
  // the other documents only show the box when payments are recorded.
  const isInvoice =
    data.docType === "sales_invoice" || data.docType === "purchase_invoice"
  if (payments.length === 0 && !isInvoice) return null
  const navy = headerColor(theme)

  let bandLabel = "Règlement :"
  let lines: string[] = []
  if (payments.length === 1) {
    const payment = payments[0]
    bandLabel = `Règlement : ${payment.methodLabel}`
    const parts: string[] = []
    if (payment.reference) {
      const refLabel = payment.method === "LCN" ? "LCN" : payment.method === "cheque" ? "Chèque" : payment.methodLabel
      parts.push(`${refLabel} : ${payment.reference}`)
    }
    if (data.company.bank) parts.push(`Banque : ${data.company.bank}`)
    const date = formatDate(payment.date)
    if (date) parts.push(`Date : ${date}`)
    parts.push(`Montant : ${formatMoney(payment.amount)} DH`)
    lines = parts
  } else if (payments.length > 1) {
    bandLabel = "Règlements :"
    lines = payments.map(
      (payment) =>
        `${payment.methodLabel} : ${formatMoney(payment.amount)} DH${payment.reference ? ` — ${payment.reference}` : ""}`,
    )
  }

  return (
    <div className="w-full overflow-hidden" style={{ border: `1px solid ${navy}`, borderRadius: 4 }}>
      <div className="px-3 py-1 font-bold text-[13px]" style={{ backgroundColor: GRAY_BAND, color: navy }}>
        {bandLabel}
      </div>
      <div className={`px-3 py-1.5 text-[12px] space-y-0.5${lines.length === 0 ? " min-h-[2.25rem]" : ""}`}>
        {lines.map((line, index) => (
          <p key={index}>• {line}</p>
        ))}
      </div>
    </div>
  )
}

/** Encadré remarque: payment terms text. */
function RemarkBox({ theme, text }: { theme: BlockProps["theme"]; text: string }) {
  const navy = headerColor(theme)
  return (
    <div className="w-full p-3" style={{ border: `1px solid ${navy}`, borderRadius: 4 }}>
      <p className="font-bold text-[13px] mb-1" style={{ color: navy }}>
        Remarque :
      </p>
      <p className="text-[11.5px] leading-snug whitespace-pre-wrap">{text}</p>
    </div>
  )
}

/**
 * Bottom row of the invoice: répartition TVA, encadré règlement and
 * remarque, laid out to mirror the reference sheet. Columns collapse
 * individually when their data is absent.
 */
export function DocumentSummaryBlock({ data, theme, options }: BlockProps) {
  const showTaxTable = opt(options, "showTaxTable", true)
  const showPaymentSummary = opt(options, "showPaymentSummary", true)
  const showRemark = opt(options, "showRemark", true)

  const cells: React.ReactNode[] = []
  if (showTaxTable) {
    cells.push(<TaxTable key="tax" data={data} theme={theme} />)
  }
  if (showPaymentSummary) {
    cells.push(<PaymentBox key="payment" data={data} theme={theme} />)
  }
  const remarkText = String(opt(options, "remarkText", "") ?? "").trim()
  if (showRemark && remarkText) {
    cells.push(<RemarkBox key="remark" theme={theme} text={remarkText} />)
  }

  if (cells.length === 0) return null

  return (
    <div
      className="grid gap-4 mb-5 items-start"
      style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}
    >
      {cells}
    </div>
  )
}
