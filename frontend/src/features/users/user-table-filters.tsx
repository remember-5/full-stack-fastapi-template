import { ChevronDown, X } from "lucide-react"
import { DataTableSearch } from "@/components/controls/data-table/data-table-toolbar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UpdateUserTableSearch, UserTableSearch } from "./user-table-state"

type UserRoleFilter = UserTableSearch["role"]
type UserStatusFilter = UserTableSearch["status"]
type UserCreatedAtFilter = UserTableSearch["created"]

const roleFilterLabels: Record<UserRoleFilter, string> = {
  all: "角色",
  superuser: "超级用户",
  user: "普通用户",
}

const statusFilterLabels: Record<UserStatusFilter, string> = {
  all: "状态",
  active: "启用",
  inactive: "停用",
}

const createdAtFilterLabels: Record<UserCreatedAtFilter, string> = {
  all: "创建时间",
  today: "今天",
  "7d": "最近 7 天",
  "30d": "最近 30 天",
}

function UserFilterMenu<TValue extends string>({
  label,
  value,
  options,
  onValueChange,
}: {
  label: string
  value: TValue
  options: Array<{ value: TValue; label: string }>
  onValueChange: (value: TValue) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-[34px] rounded-md bg-card px-2.5 text-[13px]"
        >
          {label}
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(nextValue) => onValueChange(nextValue as TValue)}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function UserTableFilters({
  search,
  onSearchChange,
  hasFilters,
}: {
  search: UserTableSearch
  onSearchChange: UpdateUserTableSearch
  hasFilters: boolean
}) {
  const filter = (patch: Partial<UserTableSearch>, replace = false) =>
    onSearchChange({ ...patch, page: 1 }, { replace })
  return (
    <>
      <DataTableSearch
        label="搜索用户名"
        placeholder="用户名"
        maxLength={50}
        value={search.username}
        onChange={(username) => filter({ username }, true)}
      />
      <DataTableSearch
        label="搜索邮箱"
        placeholder="邮箱"
        maxLength={255}
        value={search.email}
        onChange={(email) => filter({ email }, true)}
      />
      <UserFilterMenu
        label={roleFilterLabels[search.role]}
        value={search.role}
        options={[
          { value: "all", label: "全部角色" },
          { value: "superuser", label: "超级用户" },
          { value: "user", label: "普通用户" },
        ]}
        onValueChange={(role) => filter({ role })}
      />
      <UserFilterMenu
        label={statusFilterLabels[search.status]}
        value={search.status}
        options={[
          { value: "all", label: "全部状态" },
          { value: "active", label: "启用" },
          { value: "inactive", label: "停用" },
        ]}
        onValueChange={(status) => filter({ status })}
      />
      <UserFilterMenu
        label={createdAtFilterLabels[search.created]}
        value={search.created}
        options={[
          { value: "all", label: "任意时间" },
          { value: "today", label: "今天" },
          { value: "7d", label: "最近 7 天" },
          { value: "30d", label: "最近 30 天" },
        ]}
        onValueChange={(created) => filter({ created })}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={!hasFilters}
        onClick={() =>
          filter({
            username: "",
            email: "",
            role: "all",
            status: "all",
            created: "all",
          })
        }
      >
        <X className="size-3.5" />
        重置
      </Button>
    </>
  )
}
