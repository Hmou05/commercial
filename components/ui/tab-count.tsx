type TabCountProps = {
  value: number
}

export function TabCount({ value }: TabCountProps) {
  return (
    <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium tabular-nums text-muted-foreground">
      {value}
    </span>
  )
}
