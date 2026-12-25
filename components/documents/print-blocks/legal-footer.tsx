import { headerColor, opt, type BlockProps } from "./shared"

function FooterLine({ parts }: { parts: string[] }) {
  return (
    <span className="inline-flex flex-wrap items-baseline">
      {parts.map((part, index) => (
        <span key={part} className="whitespace-nowrap">
          {index > 0 && <span className="mx-1.5 font-normal">|</span>}
          {part}
        </span>
      ))}
    </span>
  )
}

/** Legal identity band at the bottom of the sheet (navy bar, white text). */
export function LegalFooterBlock({ data, theme, options }: BlockProps) {
  const company = data.company
  const navy = headerColor(theme)
  const address =
    opt(options, "showAddress", true) && company.address
      ? `ADRESSE: ${[company.address, opt(options, "showCity", false) && company.city ? company.city : ""].filter(Boolean).join(", ")}`
      : ""
  const phone = opt(options, "showPhone", true) && company.phone ? `TEL: ${company.phone}` : ""
  const ice = opt(options, "showIce", true) && company.ice ? `ICE: ${company.ice}` : ""
  const rc = opt(options, "showRc", true) && company.rc ? `RC: ${company.rc}` : ""
  const patente = opt(options, "showPatente", true) && company.patente ? `PATENTE: ${company.patente}` : ""

  const all = [address, phone, ice, patente, rc].filter(Boolean)
  if (all.length === 0) return null

  return (
    <div
      className="mt-auto px-3 py-2 text-[10.5px] font-bold tracking-tight text-white"
      style={{ backgroundColor: navy }}
    >
      <div className="flex flex-wrap justify-center gap-y-1">
        <FooterLine parts={all} />
      </div>
    </div>
  )
}
