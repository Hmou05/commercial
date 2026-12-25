import { amountToWordsFr } from "@/lib/number-to-words-fr"
import { headerColor, opt, type BlockProps } from "./shared"

/** "Arrêté(e) la/le présent(e) {type} à la somme de : …" in a box. */
export function AmountWordsBlock({ data, theme, options }: BlockProps) {
  const pattern = opt(
    options,
    "labelPattern",
    "Arrêté le présent {type} à la somme de :",
  ) as string
  const typeLabel =
    data.typeLabel.charAt(0) + data.typeLabel.slice(1).toLowerCase()
  const label = pattern.replace("{type}", typeLabel)
  const words = amountToWordsFr(data.totalTtc)

  return (
    <div className="mb-4">
      <div
        className="px-3 py-1.5 rounded-md text-[13px]"
        style={{ border: `1px solid ${headerColor(theme)}` }}
      >
        {label} <span className="font-bold">{words}</span>
      </div>
    </div>
  )
}
