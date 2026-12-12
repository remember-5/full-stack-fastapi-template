import { createFileRoute, redirect } from "@tanstack/react-router"
import { LoginPage } from "@/features/auth/login-page"
import { getLoginRedirect } from "@/features/auth/login-redirect"

type LoginSearch = {
  redirect?: string
}

function validateLoginSearch(search: Record<string, unknown>): LoginSearch {
  return {
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }
}

export const Route = createFileRoute("/_auth/login")({
  component: LoginRoute,
  validateSearch: validateLoginSearch,
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated()) {
      throw redirect({ ...getLoginRedirect(search.redirect), replace: true })
    }
  },
  head: () => ({
    meta: [
      {
        title: "登录 - FastAPI Template",
      },
    ],
  }),
})

function LoginRoute() {
  const { redirect } = Route.useSearch()
  return <LoginPage redirectTo={getLoginRedirect(redirect)} />
}
