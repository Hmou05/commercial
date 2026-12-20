import { formatDate, formatTime } from "@/lib/document-print-data"
import { displayNumber, opt, type BlockProps } from "./shared"

function BoxTitle({ children }: { children: string }) {
  return (
    <div className="bg-gray-100 border-b border-black rounded-t-[18px] -mt-4 -mx-4 mb-2 p-2 text-center font-black uppercase text-lg">
      {children}
    </div>
  )
}

/** The classic side-by-side rounded boxes: document info and party info. */
export function InfoBoxesBlock({ data, options }: BlockProps) {
  const showDocumentBox = opt(options, "showDocumentBox", true)
  const showPartnerBox = opt(options, "showPartnerBox", true)

  if (!showDocumentBox && !showPartnerBox) return null

  const time = formatTime(data.date)
  const partnerRows: Array<[string, string]> = []
  if (opt(options, "showPartnerAddress", true) && data.party.address)
    partnerRows.push(["Adresse :", String(data.party.address).toUpperCase()])
  if (opt(options, "showPartnerCode", true) && data.party.code)
    partnerRows.push(["Code :", String(data.party.code)])
  if (opt(options, "showPartnerPhone", true) && data.party.phone)
    partnerRows.push(["Tél :", String(data.party.phone)])
  if (opt(options, "showPartnerEmail", false) && data.party.email)
    partnerRows.push(["E-mail :", String(data.party.email)])
  if (opt(options, "showPartnerIce", false) && data.party.ice)
    partnerRows.push(["ICE :", String(data.party.ice)])

  const partyNameLabel = data.partyTitle.charAt(0) + data.partyTitle.slice(1).toLowerCase()

  return (
    <div className={showDocumentBox && showPartnerBox ? "grid grid-cols-2 gap-8 mb-6" : "mb-6"}>
      {showDocumentBox && (
        <div className="border-[1.5px] border-black rounded-[20px] p-4 flex flex-col bg-white relative">
          <BoxTitle>{data.typeLabel}</BoxTitle>
          <div className="grid grid-cols-[100px_1fr] gap-y-2 gap-x-2 text-[14px]">
            <span className="font-bold">Num :</span>
            <span className="font-medium">{displayNumber(data, options)}</span>
            <span className="font-bold">Date :</span>
            <span className="font-medium">
              {formatDate(data.date)}
              {opt(options, "showTime", true) && time ? ` à ${time}` : ""}
            </span>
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
      )}
      {showPartnerBox && (
        <div className="border-[1.5px] border-black rounded-[20px] p-4 flex flex-col bg-white">
          <BoxTitle>{partyNameLabel}</BoxTitle>
          <div className="grid grid-cols-[100px_1fr] gap-y-2 gap-x-2 text-[14px]">
            <span className="font-bold">{partyNameLabel} :</span>
            <span className="font-black uppercase">{data.party.name}</span>
            {partnerRows.map(([label, value]) => (
              <div key={label} className="col-span-2 grid grid-cols-[100px_1fr] gap-x-2">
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
