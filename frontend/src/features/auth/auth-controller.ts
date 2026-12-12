import type { QueryClient } from "@tanstack/react-query"
import { resetApiRequests } from "@/lib/api-client"
import { isSessionUnauthorized } from "@/lib/api-error"

const ACCESS_TOKEN_KEY = "access_token"

export type AuthController = typeof authController

function getToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

function clearSessionData(queryClient: QueryClient) {
  resetApiRequests()
  queryClient.clear()
}

function endSession(queryClient: QueryClient) {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  clearSessionData(queryClient)
}

export const authController = {
  getToken,
  isAuthenticated: () => Boolean(getToken()),
  startSession(queryClient: QueryClient, token: string) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
    clearSessionData(queryClient)
  },
  endSession,
  expireSession(queryClient: QueryClient, error: unknown) {
    // A request from a previous account can finish after a new login.
    if (!isSessionUnauthorized(error, getToken())) return false
    endSession(queryClient)
    return true
  },
  syncSession(queryClient: QueryClient, event: StorageEvent) {
    if (event.storageArea !== localStorage) return
    if (event.key !== ACCESS_TOKEN_KEY && event.key !== null) return
    clearSessionData(queryClient)
    // Remount the app so open forms and route guards use the new identity.
    window.location.reload()
  },
}
