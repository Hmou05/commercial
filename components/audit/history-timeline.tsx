"use client"

import { getAuditHistory, formatAuditChange } from "@/lib/audit-service"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface HistoryTimelineProps {
  recordid: number
  tableName: string
}

export async function HistoryTimeline({ recordId, tableName }: HistoryTimelineProps) {
  const [history, setHistory] = useState<any[]>([])

  useEffect(() => {
    const loadHistory = async () => {
      const logs = await getAuditHistory(tableName, recordId)
      setHistory(logs)
    }
    loadHistory()
  }, [recordId, tableName])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Change History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No changes recorded</p>
          ) : (
            history.map((entry, index) => (
              <div key={entry.id} className="relative">
                {index !== history.length - 1 && <div className="absolute left-3 top-8 w-0.5 h-full bg-border" />}
                <div className="flex gap-4">
                  <div className="relative z-10">
                    <Badge variant={entry.operation === "DELETE" ? "destructive" : "secondary"}>
                      {entry.operation}
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {entry.changed_by_name || "System"}{" "}
                      <span className="text-muted-foreground font-normal">
                        {entry.operation === "INSERT"
                          ? "created"
                          : entry.operation === "UPDATE"
                            ? "updated"
                            : "deleted"}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{new Date(entry.changed_at).toLocaleString()}</p>
                    {entry.operation === "UPDATE" && entry.new_values && (
                      <details className="mt-2">
                        <summary className="text-xs text-primary cursor-pointer hover:underline">View changes</summary>
                        <div className="mt-1 space-y-0.5 text-xs">
                          {Object.entries(entry.new_values).map(([key, newVal]: [string, any]) => {
                            const oldVal = entry.old_values?.[key]
                            if (oldVal === newVal) return null
                            return (
                              <div key={key} className="text-muted-foreground">
                                <span className="font-medium">{key}:</span> {formatAuditChange(oldVal, newVal)}
                              </div>
                            )
                          })}
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
