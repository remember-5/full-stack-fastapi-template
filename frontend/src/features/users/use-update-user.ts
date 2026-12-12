import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { type UserUpdate, usersUpdateUser } from "@/client"
import { syncCurrentUser } from "@/features/auth/current-user"
import { useLogout } from "@/features/auth/use-auth"
import { unwrapData } from "@/lib/api-client"
import { invalidateUserLists } from "./user-queries"
import { usersQueryKeys } from "./user-query-keys"

export function useUpdateUser(userId: string) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const logout = useLogout()

  return useMutation({
    mutationFn: async (userUpdate: UserUpdate) =>
      unwrapData(await usersUpdateUser({ user_id: userId, userUpdate })),
    onSuccess: (user, patch) => {
      if (syncCurrentUser(client, user)) {
        if (!user.is_active) return logout()
        if (!user.is_superuser) {
          client.removeQueries({ queryKey: usersQueryKeys.lists() })
          void navigate({ to: "/", replace: true })
          return
        }
      }
      // Password-only changes do not affect visible columns, sorting or filters.
      if (Object.keys(patch).some((field) => field !== "password")) {
        void invalidateUserLists(client)
      }
    },
  })
}
