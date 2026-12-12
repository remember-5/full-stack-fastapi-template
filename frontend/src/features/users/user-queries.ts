import { type QueryClient, queryOptions } from "@tanstack/react-query"
import { usersReadUsers } from "@/client"
import { unwrapData } from "@/lib/api-client"
import { usersQueryKeys } from "./user-query-keys"
import type { UserListQuery } from "./user-table-state"

export function userListQueryOptions(query: UserListQuery) {
  return queryOptions({
    queryKey: usersQueryKeys.list(query),
    queryFn: async ({ signal }) =>
      unwrapData(await usersReadUsers(query, { signal })),
  })
}

export function invalidateUserLists(client: QueryClient) {
  return client.invalidateQueries({ queryKey: usersQueryKeys.lists() })
}
