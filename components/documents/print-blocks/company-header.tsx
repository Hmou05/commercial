import { opt, type BlockProps } from "./shared"

/** Logo, company name and activity subtitle. */
export function CompanyHeaderBlock({ data, theme, options }: BlockProps) {
  const alignment = opt(options, "alignment", "center") as "center" | "left"
  return (
    <div
      className="flex flex-col mb-6"
      style={{ alignItems: alignment === "left" ? "flex-start" : "center", textAlign: alignment === "left" ? "left" : "center" }}
    >
      <div className="flex items-center gap-6 mb-2">
        {opt(options, "showLogo", true) &&
          (data.company.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.company.logo_url} alt="Logo" className="h-16 object-contain" />
          ) : (
            <div
              className="text-white font-bold text-xl px-2 py-1 rounded leading-none"
              style={{ backgroundColor: theme.accent }}
            >
              {(data.company.name || "S").charAt(0)}
            </div>
          ))}
        <h1 className="text-3xl font-black tracking-tight uppercase">{data.company.name}</h1>
      </div>
      {opt(options, "showDivider", true) && <div className="w-full h-0.5 bg-black mb-1" />}
      {opt(options, "showSubtitle", true) && data.company.subtitle && (
        <h2 className="text-xl font-bold italic tracking-wide underline underline-offset-4">
          {data.company.subtitle}
        </h2>
      )}
    </div>
  )
}
