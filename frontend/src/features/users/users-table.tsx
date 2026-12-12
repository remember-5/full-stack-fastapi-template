import {
  getCoreRowModel,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table"
import { type ReactNode, useState } from "react"
import { DataTable } from "@/components/controls/data-table/data-table"
import { DataTableToolbar } from "@/components/controls/data-table/data-table-toolbar"
import { DataTableViewOptions } from "@/components/controls/data-table/data-table-view-options"
import { columns, type UserTableData } from "./user-columns"
import { UserTableFilters } from "./user-table-filters"
import {
  type UpdateUserTableSearch,
  type UserTableSearch,
  userTableSearchSchema,
} from "./user-table-state"

export function UsersTable({
  data,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
  totalCount,
  action,
}: {
  data: UserTableData[]
  loading: boolean
  error?: string
  onRetry: () => void
  search: UserTableSearch
  onSearchChange: UpdateUserTableSearch
  totalCount: number
  action?: ReactNode
}) {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const pagination = { pageIndex: search.page - 1, pageSize: search.pageSize }
  const sorting = [{ id: search.sort, desc: search.order === "desc" }]
  const table = useReactTable({
    data,
    columns,
    getRowId: (user) => user.id,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    enableMultiSort: false,
    rowCount: totalCount,
    state: { pagination, sorting, columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater
      onSearchChange({
        page: next.pageIndex + 1,
        pageSize: userTableSearchSchema.shape.pageSize.parse(next.pageSize),
      })
    },
    onSortingChange: (updater) => {
      const next = (
        typeof updater === "function" ? updater(sorting) : updater
      )[0]
      onSearchChange({
        page: 1,
        sort: userTableSearchSchema.shape.sort.parse(next?.id),
        order: next ? (next.desc ? "desc" : "asc") : "desc",
      })
    },
  })
  const hasFilters = Boolean(
    search.username ||
      search.email ||
      search.role !== "all" ||
      search.status !== "all" ||
      search.created !== "all",
  )

  return (
    <DataTable
      table={table}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyMessage={hasFilters ? "没有符合条件的用户。" : "暂无用户。"}
      toolbar={
        <DataTableToolbar
          actions={
            <>
              <DataTableViewOptions table={table} />
              {action}
            </>
          }
        >
          <UserTableFilters
            search={search}
            onSearchChange={onSearchChange}
            hasFilters={hasFilters}
          />
        </DataTableToolbar>
      }
    />
  )
}
