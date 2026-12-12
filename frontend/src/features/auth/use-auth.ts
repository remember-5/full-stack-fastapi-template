import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { authController } from "./auth-controller"
import { currentUserQuery } from "./current-user"

export function useAuth() {
  const { data: user } = useQuery({
    ...currentUserQuery,
    enabled: authController.isAuthenticated(),
  })
  return { user }
}

export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  return () => {
    authController.endSession(queryClient)
    void navigate({ to: "/login", replace: true })
  }
}
