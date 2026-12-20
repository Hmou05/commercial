import { opt, type BlockProps } from "./shared"

function FooterLine({ parts }: { parts: string[] }) {
  const joined = parts.filter(Boolean).join(" - ")
  if (!joined) return null
  return <p>{joined}</p>
}

/** Legal identity band at the bottom of the sheet. */
export function LegalFooterBlock({ data, options }: BlockProps) {
  const company = data.company
  const address = opt(options, "showAddress", true) && company.address ? `ADRESS: ${company.address}` : ""
  const phone = opt(options, "showPhone", true) && company.phone ? `TEL: ${company.phone}` : ""
  const ice = opt(options, "showIce", true) && company.ice ? `ICE: ${company.ice}` : ""
  const rc = opt(options, "showRc", true) && company.rc ? `RC: ${company.rc}` : ""
  const patente = opt(options, "showPatente", true) && company.patente ? `PATENTE: ${company.patente}` : ""
  const city = opt(options, "showCity", false) && company.city ? `VILLE: ${company.city}` : ""

  const hasAny = address || phone || ice || rc || patente || city
  if (!hasAny) return null

  return (
    <div className="mt-auto bg-gray-200 p-2 text-[10px] text-center font-black uppercase tracking-tight">
      <div className="flex flex-col gap-1">
        <FooterLine parts={[address, city]} />
        <FooterLine parts={[phone, ice, rc, patente]} />
      </div>
    </div>
  )
}
