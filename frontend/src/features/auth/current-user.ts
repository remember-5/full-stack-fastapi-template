import { type QueryClient, queryOptions } from "@tanstack/react-query"
import { type UserPublic, usersReadUserMe } from "@/client"
import { unwrapData } from "@/lib/api-client"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "me"] as const,
  queryFn: async ({ signal }) => unwrapData(await usersReadUserMe({ signal })),
  staleTime: 30_000,
})

export function syncCurrentUser(client: QueryClient, user: UserPublic) {
  const { queryKey } = currentUserQuery
  if (client.getQueryData(queryKey)?.id !== user.id) return false
  // A background read started before the update must not overwrite the response.
  void client.cancelQueries({ queryKey })
  client.setQueryData(queryKey, user)
  return true
}
