import { opt, type BlockProps } from "./shared"

/** Company bank details (IBAN/RIB), pulled from settings. */
export function PaymentBankBlock({ data, options }: BlockProps) {
  const onlyOnInvoice = opt(options, "onlyOnInvoice", true)
  if (onlyOnInvoice && data.docType !== "sales_invoice" && data.docType !== "purchase_invoice") {
    return null
  }
  if (!data.company.bank && !data.company.rib) return null

  const title = opt(options, "title", "Coordonnées bancaires") as string

  return (
    <div className="mb-4 text-[12px]">
      <p className="font-bold uppercase mb-1">{title}</p>
      <p>{data.company.bank}</p>
      {data.company.rib && <p className="font-mono">RIB : {data.company.rib}</p>}
    </div>
  )
}
