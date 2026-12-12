import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import ReactDOM from "react-dom/client"
import { ThemeProvider } from "./components/theme-provider"
import { Toaster } from "./components/ui/sonner"
import { TooltipProvider } from "./components/ui/tooltip"
import { authController } from "./features/auth/auth-controller"
import "./index.css"
import { configureApiClient } from "./lib/api-client"
import { isForbiddenApiError, isUnauthorizedApiError } from "./lib/api-error"
import { routeTree } from "./routeTree.gen"

configureApiClient(import.meta.env.VITE_API_URL, authController.getToken)

const handleSessionExpiry = (error: Error) => {
  if (!authController.expireSession(queryClient, error)) return
  void router.navigate({
    to: "/login",
    search: { redirect: router.state.location.href },
    replace: true,
  })
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        !isUnauthorizedApiError(error) &&
        !isForbiddenApiError(error) &&
        failureCount < 3,
    },
  },
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (!query.meta?.handlesAuthRedirect) handleSessionExpiry(error)
    },
  }),
  mutationCache: new MutationCache({
    onError: handleSessionExpiry,
  }),
})

window.addEventListener("storage", (event) => {
  authController.syncSession(queryClient, event)
})

const router = createRouter({
  routeTree,
  context: {
    queryClient,
    auth: authController,
  },
})
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

const root = document.getElementById("root")
if (!root) throw new Error("Missing #root element")

ReactDOM.createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <TooltipProvider delayDuration={0}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
          <Toaster richColors closeButton />
        </QueryClientProvider>
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
)
