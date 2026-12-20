import { amountToWordsFr } from "@/lib/number-to-words-fr"
import { opt, type BlockProps } from "./shared"

/** "Arrêté le présent {type} à la somme de : …" in words. */
export function AmountWordsBlock({ data, options }: BlockProps) {
  const pattern = opt(
    options,
    "labelPattern",
    "Arrêté le présent {type} à la somme de :",
  ) as string
  const label = pattern.replace("{type}", data.typeLabel.toLowerCase())
  const words = amountToWordsFr(data.totalTtc)

  return (
    <div className="mb-4">
      <p className="text-[14px]">
        {label} <span className="font-bold">{words}</span>
      </p>
    </div>
  )
}
