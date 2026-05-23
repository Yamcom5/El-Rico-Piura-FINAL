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
    <>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead
                key={column.key}
                className={`${column.align === 'right' ? 'text-right' : ''} ${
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
            <TableRow key={getRowKey(item)}>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  className={`${column.align === 'right' ? 'text-right' : ''} ${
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
    </>
  )
}
