import { useMemo } from 'react'
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel,
  getSortedRowModel, useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { Button } from './ui/button'
import { Input } from './ui/input'

interface DataTableProps<TData extends { id: string }> {
  columns: ColumnDef<TData>[]
  data: TData[]
  label: string
  search?: { columnId: string; value: string; onChange: (value: string) => void }
  lockNavigation?: boolean
}

export function DataTable<TData extends { id: string }>({ columns, data, label, search, lockNavigation = false }: DataTableProps<TData>) {
  const searchColumnId = search?.columnId
  const searchValue = search?.value
  const columnFilters = useMemo(() => searchColumnId && searchValue ? [{ id: searchColumnId, value: searchValue }] : [], [searchColumnId, searchValue])
  const table = useReactTable({
    data, columns,
    getRowId: (row) => row.id,
    enableMultiSort: false,
    autoResetPageIndex: !lockNavigation,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
    state: { columnFilters },
  })
  const rows = table.getRowModel().rows
  const resultCount = table.getFilteredRowModel().rows.length

  return (
    <div className="space-y-4">
      {search && (
        <Input
          aria-label={`Search ${label.toLowerCase()}`}
          placeholder="Search by name..."
          className="max-w-sm"
          disabled={lockNavigation}
          value={search.value}
          onChange={(event) => search.onChange(event.target.value)}
        />
      )}
      <div className="rounded-lg border bg-card">
        <Table>
          <caption className="sr-only">{label}</caption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <TableHead key={header.id} colSpan={header.colSpan} aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            )) : (
              <TableRow><TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 text-center text-muted-foreground">
                {data.length ? 'No matching results.' : `No ${label.toLowerCase()} yet.`}
              </TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p role="status" className="text-muted-foreground">{resultCount} {resultCount === 1 ? 'result' : 'results'}</p>
        <div className="flex items-center gap-2">
          <span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={lockNavigation || !table.getCanPreviousPage()}>Previous</Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={lockNavigation || !table.getCanNextPage()}>Next</Button>
        </div>
      </div>
    </div>
  )
}
