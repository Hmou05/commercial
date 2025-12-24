"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Check, Circle } from "lucide-react"
import { formatDateTime } from "@/lib/date-utils"
import { cn } from "@/lib/utils"

interface StatusTimelineProps {
  history: Array<{
    status: string
    changed_at: string
    changed_by_name: string
  }>
}

export function StatusTimeline({ history }: StatusTimelineProps) {
  if (history.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Status History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history.map((item, index) => (
            <div key={index} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2",
                    index === 0
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted bg-background text-muted-foreground",
                  )}
                >
                  {index === 0 ? <Check className="h-4 w-4" /> : <Circle className="h-3 w-3 fill-current" />}
                </div>
                {index < history.length - 1 && <div className="h-full w-0.5 bg-border" />}
              </div>
              <div className="flex-1 pb-4">
                <p className="font-medium">{item.status}</p>
                <p className="text-sm text-muted-foreground">
                  {formatDateTime(item.changed_at)} by {item.changed_by_name}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
