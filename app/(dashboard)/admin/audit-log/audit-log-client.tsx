"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatAuditChange } from "@/lib/audit-utils"
import { ExportButton } from "@/components/export/export-button"

interface AuditLog {
  id: number
  table_name: string
  record_id: number
  operation: "INSERT" | "UPDATE" | "DELETE"
  old_values?: Record<string, any>
  new_values?: Record<string, any>
  changed_by: string
  changed_by_name: string
  changed_at: string
  ip_address?: string
  user_agent?: string
}

interface AuditLogClientProps {
  initialLogs: AuditLog[]
}

export function AuditLogClient({ initialLogs }: AuditLogClientProps) {
  const [logs] = useState(initialLogs)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterTable, setFilterTable] = useState<string>("all")
  const [filterOperation, setFilterOperation] = useState<string>("all")

  const tables = Array.from(new Set(logs.map((l) => l.table_name)))
  const operations = Array.from(new Set(logs.map((l) => l.operation)))

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.table_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.record_id ||
      log.changed_by_name.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesTable = filterTable === "all" || log.table_name === filterTable
    const matchesOperation = filterOperation === "all" || log.operation === filterOperation

    return matchesSearch && matchesTable && matchesOperation
  })

  return (
    <div className="space-y-4">
      <div className="flex gap-2 justify-between">
        <div className="flex gap-2 flex-1">
          <Input
            placeholder="Search by table, record ID, or user..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1"
          />
          <Select value={filterTable} onValueChange={setFilterTable}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tables</SelectItem>
              {tables.map((table) => (
                <SelectItem key={table} value={table}>
                  {table}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterOperation} onValueChange={setFilterOperation}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Operations</SelectItem>
              {operations.map((op) => (
                <SelectItem key={op} value={op}>
                  {op}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ExportButton data={filteredLogs} filename="audit-logs" dateFields={["changed_at"]} />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Table</TableHead>
            <TableHead>Record ID</TableHead>
            <TableHead>Operation</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredLogs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(log.changed_at).toLocaleString()}
              </TableCell>
              <TableCell className="font-medium text-sm">{log.changed_by_name || "System"}</TableCell>
              <TableCell className="text-sm">{log.table_name}</TableCell>
              <TableCell className="text-sm font-mono text-muted-foreground">{log.record_id}...</TableCell>
              <TableCell>
                <Badge
                  variant={
                    log.operation === "INSERT" ? "default" : log.operation === "UPDATE" ? "secondary" : "destructive"
                  }
                >
                  {log.operation}
                </Badge>
              </TableCell>
              <TableCell className="text-sm">
                {log.operation === "UPDATE" && log.old_values && log.new_values ? (
                  <details className="cursor-pointer">
                    <summary className="text-primary hover:underline">View changes</summary>
                    <div className="mt-2 space-y-1 text-xs">
                      {Object.entries(log.new_values).map(([key, newVal]) => {
                        const oldVal = log.old_values?.[key]
                        if (oldVal === newVal) return null
                        return (
                          <div key={key} className="text-muted-foreground">
                            <span className="font-medium">{key}:</span> {formatAuditChange(oldVal, newVal)}
                          </div>
                        )
                      })}
                    </div>
                  </details>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {filteredLogs.length === 0 && <div className="text-center py-8 text-muted-foreground">No audit logs found</div>}
    </div>
  )
}
