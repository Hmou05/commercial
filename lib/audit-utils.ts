export function formatAuditChange(oldValue: any, newValue: any): string {
    if (oldValue === newValue) return "No change"

    const oldStr = oldValue === null ? "empty" : String(oldValue)
    const newStr = newValue === null ? "empty" : String(newValue)

    return `${oldStr} → ${newStr}`
}
