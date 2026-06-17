"use client"

import * as React from "react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  useReactTable,
} from "@tanstack/react-table"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronLeft, ChevronRight, Search, X, Columns, Command } from "lucide-react"
import { Kbd } from "@/components/ui/kbd"
import { DataTableFacetedFilter } from "./data-table-faceted-filter"
import { useSettings } from "@/app/providers/settings-context"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  searchKey?: string
  searchPlaceholder?: string
  pageSize?: number
  filters?: {
    columnId: string
    title: string
    options: { label: string; value: string }[]
  }[]
  customFilters?: React.ReactNode
  onResetFilters?: () => void
  hasActiveFilters?: boolean
  children?: React.ReactNode
  enableSelection?: boolean
  selectedIds?: (string | number)[]
  onSelectionChange?: (ids: (string | number)[]) => void
  selectionIdKey?: string
  showColumnToggle?: boolean
  onRowClick?: (row: TData) => void
}

export function DataTable<TData extends Record<string, any>, TValue>({
  columns,
  data,
  searchKey,
  searchPlaceholder = "Search...",
  pageSize,
  filters = [],
  customFilters,
  onResetFilters,
  hasActiveFilters,
  children,
  enableSelection = false,
  selectedIds: externalSelectedIds,
  onSelectionChange,
  selectionIdKey = "id",
  showColumnToggle = true,
  onRowClick,
}: DataTableProps<TData, TValue>) {
  const { settings } = useSettings()
  const defaultPageSize = pageSize || settings.performance.paginationSize || 50

  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [internalSelectedIds, setInternalSelectedIds] = React.useState<(string | number)[]>([])

  const selectedIds = externalSelectedIds ?? internalSelectedIds

  const selectId = (id: string | number) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((sid) => sid !== id)
      : [...selectedIds, id]
    if (onSelectionChange) onSelectionChange(next)
    else setInternalSelectedIds(next)
  }

  const allColumns = React.useMemo(() => {
    if (!enableSelection) return columns
    const selectionCol: ColumnDef<TData, any> = {
      id: "_selection",
      header: () => (
        <Checkbox
          checked={selectedIds.length === data.length && data.length > 0}
          onCheckedChange={() => {
            if (selectedIds.length === data.length) {
              const next: (string | number)[] = []
              if (onSelectionChange) onSelectionChange(next)
              else setInternalSelectedIds(next)
            } else {
              const allIds = data.map((row) => String(row[selectionIdKey]))
              if (onSelectionChange) onSelectionChange(allIds)
              else setInternalSelectedIds(allIds)
            }
          }}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selectedIds.includes(String(row.original[selectionIdKey]))}
          onCheckedChange={() => selectId(String(row.original[selectionIdKey]))}
          aria-label="Select row"
          onClick={(e) => e.stopPropagation()}
        />
      ),
      size: 36,
      enableSorting: false,
      enableHiding: false,
    }
    return [selectionCol, ...columns]
  }, [columns, enableSelection, selectedIds, data, selectionIdKey])

  const hideColIds = React.useMemo(() => {
    if (!enableSelection) return undefined
    return ["_selection"]
  }, [enableSelection])

  const table = useReactTable({
    data,
    columns: allColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
    initialState: {
      pagination: {
        pageSize: defaultPageSize,
      },
    },
  })

  const columnToggleableColumns = React.useMemo(() => {
    return table
      .getAllColumns()
      .filter((col) => col.getCanHide() && !hideColIds?.includes(col.id))
  }, [table, hideColIds])

  function columnLabel(columnId: string): string {
    const col = table.getAllColumns().find((c) => c.id === columnId)
    if (!col) return columnId
    const header = col.columnDef.header
    if (typeof header === "string") return header
    return columnId
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {searchKey && (
            <div className="relative max-w-64 flex-1 min-w-[120px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder={searchPlaceholder}
                value={(table.getColumn(searchKey)?.getFilterValue() as string) ?? ""}
                onChange={(event) =>
                  table.getColumn(searchKey)?.setFilterValue(event.target.value)
                }
                className="pl-8 pr-8 h-8 text-xs border-muted-foreground/20 bg-background/50 focus-visible:ring-primary/20"
              />
              <Kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px]">/</Kbd>
            </div>
          )}
          {filters.map(
            (filter) =>
              table.getColumn(filter.columnId) && (
                <DataTableFacetedFilter
                  key={filter.columnId}
                  column={table.getColumn(filter.columnId)}
                  title={filter.title}
                  options={filter.options}
                />
              ),
          )}
          {customFilters}
          {(table.getState().columnFilters.length > 0 || hasActiveFilters) && (
            <Button
              variant="ghost"
              onClick={() => {
                table.resetColumnFilters()
                if (onResetFilters) onResetFilters()
              }}
              className="h-8 px-2 text-xs font-semibold"
            >
              <X className="mr-1 size-3.5" />
              Clear
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {showColumnToggle && columnToggleableColumns.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="size-8">
                  <Columns className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground px-2 py-1.5">
                  Columns
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {columnToggleableColumns.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="text-xs"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  >
                    {columnLabel(column.id)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {children}
        </div>
      </div>
      <div className="border border-border/40 bg-white overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/30">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="hover:bg-transparent border-border/40"
              >
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      className="h-8 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 px-3"
                      style={{
                        width: header.getSize() !== 150 ? header.getSize() : undefined,
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const rowId = String(row.original[selectionIdKey])
                return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className={`group border-border/30 transition-colors ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${
                      selectedIds.includes(rowId)
                        ? "bg-primary/5"
                        : "hover:bg-muted/10"
                    }`}
                    onClick={() => onRowClick?.(row.original)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-1.5 px-3 text-sm">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={allColumns.length}
                  className="h-24 text-center text-muted-foreground italic"
                >
                  Aucun résultat.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between px-2">
        <div className="text-xs text-muted-foreground">
          {table.getFilteredRowModel().rows.length} résultat(s)
        </div>
        <div className="flex items-center gap-4">
          <select
            className="text-xs border border-border/30 rounded bg-background h-7 px-2 text-muted-foreground"
            value={table.getState().pagination.pageSize}
            onChange={(e) => {
              table.setPageSize(Number(e.target.value))
            }}
          >
            {[25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="size-7"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <div className="flex items-center gap-1 px-1.5 min-w-[40px] justify-center">
              <span className="text-xs font-semibold text-primary">
                {table.getState().pagination.pageIndex + 1}
              </span>
              <span className="text-xs text-muted-foreground">/</span>
              <span className="text-xs font-semibold">
                {table.getPageCount()}
              </span>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="size-7"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
