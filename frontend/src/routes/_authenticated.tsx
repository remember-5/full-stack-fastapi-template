import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"
import { AppSidebar } from "@/components/app-shell/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { currentUserQuery } from "@/features/auth/current-user"

export const Route = createFileRoute("/_authenticated")({
  component: Layout,
  beforeLoad: async ({ context, location }) => {
    const redirectToLogin = () => {
      throw redirect({
        to: "/login",
        replace: true,
        search: {
          redirect: location.href,
        },
      })
    }

    if (!context.auth.isAuthenticated()) {
      redirectToLogin()
    }

    try {
      const currentUser = await context.queryClient.fetchQuery({
        ...currentUserQuery,
        retry: false,
        meta: { handlesAuthRedirect: true },
      })
      return { currentUser }
    } catch (error) {
      if (context.auth.expireSession(context.queryClient, error)) {
        redirectToLogin()
      }
      throw error
    }
  },
})

function Layout() {
  return (
    <SidebarProvider className="h-svh min-h-0 overflow-hidden">
      <AppSidebar />
      <SidebarInset className="min-h-0 overflow-hidden">
        <header className="flex h-12 shrink-0 items-center border-b px-4 md:hidden">
          <SidebarTrigger />
        </header>
        <main className="flex min-h-0 flex-1 flex-col gap-4 p-4">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
