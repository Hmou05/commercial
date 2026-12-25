import { formatDate, formatTime } from "@/lib/document-print-data"
import { tint, displayNumber, headerColor, opt, type BlockProps } from "./shared"

/**
 * The side-by-side boxes under the header: document info (with the light
 * band title) and party info. Layout mirrors the reference invoice — a
 * 1/3 document box and a 2/3 party box, no band on the party box.
 */
export function InfoBoxesBlock({ data, theme, options }: BlockProps) {
  const showDocumentBox = opt(options, "showDocumentBox", true)
  const showPartnerBox = opt(options, "showPartnerBox", true)

  if (!showDocumentBox && !showPartnerBox) return null

  const navy = headerColor(theme)
  const band = tint(theme.accent, 10)

  const time = formatTime(data.date)
  const partnerRows: Array<[string, string]> = []
  if (opt(options, "showPartnerCode", true) && data.party.code)
    partnerRows.push(["Code :", String(data.party.code)])
  if (opt(options, "showPartnerAddress", true) && data.party.address)
    partnerRows.push(["Adresse :", String(data.party.address).toUpperCase()])
  if (opt(options, "showPartnerIce", false) && data.party.ice)
    partnerRows.push(["ICE :", String(data.party.ice)])
  if (opt(options, "showPartnerPhone", true) && data.party.phone)
    partnerRows.push(["Téléphone :", String(data.party.phone)])
  if (opt(options, "showPartnerEmail", false) && data.party.email)
    partnerRows.push(["E-mail :", String(data.party.email)])

  const partyNameLabel = data.partyTitle.charAt(0) + data.partyTitle.slice(1).toLowerCase()

  return (
    <div className={showDocumentBox && showPartnerBox ? "grid grid-cols-3 gap-4 mb-5" : "mb-5"}>
      {showDocumentBox && (
        <div className={showPartnerBox ? "col-span-1" : undefined}>
          <div className="text-center font-black uppercase text-[17px] tracking-wide px-3 py-1.5 border rounded-t-md" style={{ backgroundColor: band, color: navy, borderColor: navy, borderBottomWidth: 0 }}>
            {data.typeLabel}
          </div>
          <div className="p-3 border rounded-b-md" style={{ borderColor: navy }}>
            <div className="grid grid-cols-[105px_1fr] gap-y-1.5 gap-x-2 text-[13px]">
              <span className="font-bold">Numéro :</span>
              <span className="font-bold">{displayNumber(data, options)}</span>
              <span className="font-bold">Date :</span>
              <span className="font-bold">
                {formatDate(data.date)}
                {opt(options, "showTime", false) && time ? ` à ${time}` : ""}
              </span>
              {opt(options, "showPage", true) && (
                <>
                  <span className="font-bold">Page :</span>
                  <span className="font-bold">1/1</span>
                </>
              )}
              {opt(options, "showPreparedBy", false) && data.preparedBy && (
                <>
                  <span className="font-bold">Établi par :</span>
                  <span className="font-medium">{data.preparedBy}</span>
                </>
              )}
              {opt(options, "showDueDate", false) && data.dueDate && (
                <>
                  <span className="font-bold">Échéance :</span>
                  <span className="font-medium">{formatDate(data.dueDate)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {showPartnerBox && (
        <div className={showDocumentBox ? "col-span-2 p-3 border rounded-md" : "p-3 border rounded-md"} style={{ borderColor: navy }}>
          <div className="grid grid-cols-[105px_1fr] gap-y-1.5 gap-x-2 text-[13px]">
            <span className="font-bold">{partyNameLabel} :</span>
            <span className="font-black uppercase">{data.party.name}</span>
            {partnerRows.map(([label, value]) => (
              <div key={label} className="col-span-2 grid grid-cols-[105px_1fr] gap-x-2">
                <span className="font-bold">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
