import type { AxiosResponse } from "axios"
import { client } from "@/client/client.gen"

let sessionRequests = new AbortController()

export function configureApiClient(
  baseURL: string,
  getToken: () => string | null,
) {
  client.setConfig({
    auth: () => getToken() || undefined,
    baseURL,
    signal: sessionRequests.signal,
  })
}

// Queries can supply their own signal. This also cancels pending mutations.
export function resetApiRequests() {
  sessionRequests.abort()
  sessionRequests = new AbortController()
  client.setConfig({ signal: sessionRequests.signal })
}

export function unwrapData<T>(response: AxiosResponse<T>): T {
  return response.data
}
