import { formatDate, formatTime } from "@/lib/document-print-data"
import { displayNumber, opt, type BlockProps } from "./shared"

/** Free-standing document title (FACTURE…), number and date lines. */
export function DocumentTitleBlock({ data, options }: BlockProps) {
  const showNumber = opt(options, "showNumber", true)
  const showDate = opt(options, "showDate", true)
  const showTime = opt(options, "showTime", false)
  const time = formatTime(data.date)

  return (
    <div className="text-center mb-6">
      <h1 className="text-4xl font-black uppercase tracking-tight mb-2">{data.typeLabel}</h1>
      {showNumber && <p className="text-lg font-medium">N° {displayNumber(data, options)}</p>}
      {showDate && (
        <p className="text-sm">
          Date : {formatDate(data.date)}
          {showTime && time ? ` à ${time}` : ""}
        </p>
      )}
    </div>
  )
}
