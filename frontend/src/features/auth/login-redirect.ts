import { defaultParseSearch } from "@tanstack/react-router"
import {
  type UserTableSearch,
  userTableSearchSchema,
} from "@/features/users/user-table-state"

export type LoginRedirect =
  | { to: "/" }
  | { to: "/admin"; search: UserTableSearch }

export function getLoginRedirect(target?: string): LoginRedirect {
  // Never navigate to the raw redirect string. Only restore known routes and fields.
  if (!target?.startsWith("/") || target.startsWith("//")) return { to: "/" }
  const url = URL.parse(target, window.location.origin)
  if (
    !url ||
    url.origin !== window.location.origin ||
    (url.pathname !== "/admin" && url.pathname !== "/admin/")
  )
    return { to: "/" }

  return {
    to: "/admin",
    search: userTableSearchSchema.parse(defaultParseSearch(url.search)),
  }
}
