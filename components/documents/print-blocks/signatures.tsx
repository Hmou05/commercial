import { opt, type BlockProps } from "./shared"

/** Signature / stamp boxes at the bottom of the sheet. */
export function SignaturesBlock({ options }: BlockProps) {
  const labels = [
    opt(options, "label1", "Remarque") as string,
    opt(options, "label2", "Signature Magasinier") as string,
    opt(options, "label3", "Signature Client") as string,
  ]
  const active = labels.filter((l) => l.trim().length > 0)
  if (active.length === 0) return null

  return (
    <div
      className="grid gap-6 mb-8"
      style={{ gridTemplateColumns: `repeat(${active.length}, minmax(0, 1fr))` }}
    >
      {active.map((label) => (
        <div key={label} className="flex flex-col items-center">
          <span className="text-[13px] font-bold italic underline mb-1">{label}</span>
          <div className="w-full h-24 border-[1.5px] border-black rounded-[20px]" />
        </div>
      ))}
    </div>
  )
}
