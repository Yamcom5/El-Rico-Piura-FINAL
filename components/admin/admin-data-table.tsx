import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface AdminTableColumn {
  key: string
  label: string
  align?: 'left' | 'right'
  className?: string
}

interface AdminDataTableProps<T> {
  columns: AdminTableColumn[]
  data: T[]
  getRowKey: (item: T) => string
  renderCell: (item: T, columnKey: string) => ReactNode
  emptyState?: ReactNode
}

export function AdminDataTable<T>({
  columns,
  data,
  getRowKey,
  renderCell,
  emptyState,
}: AdminDataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-xl border bg-background/70">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            {columns.map((column) => (
              <TableHead
                key={column.key}
                className={`h-11 text-xs font-bold uppercase tracking-normal text-muted-foreground ${column.align === 'right' ? 'text-right' : ''} ${
                  column.className || ''
                }`}
              >
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={getRowKey(item)} className="transition-colors hover:bg-muted/30">
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  className={`py-3 ${column.align === 'right' ? 'text-right' : ''} ${
                    column.className || ''
                  }`}
                >
                  {renderCell(item, column.key)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {data.length === 0 && emptyState}
    </div>
  )
}
