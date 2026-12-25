import { headerColor, opt, type BlockProps } from "./shared"

/** Logo, company name and activity subtitle. */
export function CompanyHeaderBlock({ data, theme, options }: BlockProps) {
  const alignment = opt(options, "alignment", "center") as "center" | "left"
  const navy = headerColor(theme)
  const left = alignment === "left"

  const logo = opt(options, "showLogo", true) && (
    data.company.logo_url ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={data.company.logo_url}
        alt="Logo"
        className={left ? "h-[72px] w-auto object-contain" : "h-16 object-contain"}
      />
    ) : (
      <div
        className="text-white font-bold text-xl px-2 py-1 rounded leading-none"
        style={{ backgroundColor: navy }}
      >
        {(data.company.name || "S").charAt(0)}
      </div>
    )
  )

  return (
    <div
      className="flex flex-col mb-5"
      style={{ alignItems: left ? "flex-start" : "center", textAlign: left ? "left" : "center" }}
    >
      <div className={left ? "flex items-center gap-5 mb-3" : "flex items-center gap-6 mb-2"}>
        {logo}
        <div>
          <h1 className={left ? "text-[28px] font-black uppercase tracking-tight leading-tight" : "text-3xl font-black tracking-tight uppercase"} style={{ color: navy }}>
            {data.company.name}
          </h1>
          {opt(options, "showSubtitle", true) && data.company.subtitle && (
            <h2
              className={left ? "text-[15px] font-semibold underline underline-offset-4" : "text-xl font-bold italic tracking-wide underline underline-offset-4"}
              style={{ color: theme.accent }}
            >
              {data.company.subtitle}
            </h2>
          )}
        </div>
      </div>
      {opt(options, "showDivider", true) && (
        <div className="w-full border-t-2 mb-1" style={{ borderColor: navy }} />
      )}
    </div>
  )
}
