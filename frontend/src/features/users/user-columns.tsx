import type { ColumnDef } from "@tanstack/react-table"
import type { UserPublic } from "@/client"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { UserActions } from "./user-actions"

export type UserTableData = UserPublic & {
  isCurrentUser: boolean
}

const userDateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
})

export const columns: ColumnDef<UserTableData>[] = [
  {
    accessorKey: "full_name",
    header: "姓名",
    cell: ({ row }) => {
      const fullName = row.original.full_name
      return (
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "truncate font-medium",
              !fullName && "text-muted-foreground",
            )}
          >
            {fullName || "暂无"}
          </span>
          {row.original.isCurrentUser ? (
            <Badge variant="outline">你</Badge>
          ) : null}
        </div>
      )
    },
  },
  {
    accessorKey: "username",
    header: "用户名",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.username}</span>
    ),
  },
  {
    accessorKey: "email",
    header: "邮箱",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.email}</span>
    ),
  },
  {
    accessorKey: "is_superuser",
    header: "角色",
    cell: ({ row }) => (
      <Badge variant={row.original.is_superuser ? "default" : "secondary"}>
        {row.original.is_superuser ? "超级用户" : "普通用户"}
      </Badge>
    ),
  },
  {
    accessorKey: "is_active",
    header: "状态",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "size-2 rounded-full",
            row.original.is_active ? "bg-emerald-500" : "bg-muted-foreground",
          )}
        />
        <span className={row.original.is_active ? "" : "text-muted-foreground"}>
          {row.original.is_active ? "启用" : "停用"}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "created_at",
    header: "创建时间",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {userDateFormatter.format(new Date(row.original.created_at))}
      </span>
    ),
  },
  {
    id: "actions",
    enableHiding: false,
    enableSorting: false,
    header: () => <span className="sr-only">操作</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <UserActions
          user={row.original}
          isCurrentUser={row.original.isCurrentUser}
        />
      </div>
    ),
  },
]
