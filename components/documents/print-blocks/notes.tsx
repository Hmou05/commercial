import { opt, type BlockProps } from "./shared"

/** Free-text notes attached to the document. */
export function NotesBlock({ data, options }: BlockProps) {
  if (!data.notes) return null
  const title = opt(options, "title", "Remarques") as string

  return (
    <div className="mb-4">
      <p className="text-[13px] font-bold uppercase mb-1">{title}</p>
      <p className="text-[13px] italic whitespace-pre-wrap border border-black rounded p-2">
        {data.notes}
      </p>
    </div>
  )
}
