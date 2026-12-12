import { AxiosError } from "axios"

type ApiErrorBody = {
  detail?: unknown
}

export function getApiErrorMessage(err: unknown): string {
  if (isForbiddenApiError(err)) return "您没有权限执行此操作。"

  if (err instanceof AxiosError) {
    const detail = (err.response?.data as ApiErrorBody | undefined)?.detail
    if (Array.isArray(detail) && detail.length > 0) {
      const firstError = detail[0] as { msg?: string }
      return firstError.msg ?? err.message
    }
    return typeof detail === "string" ? detail : err.message
  }

  return "操作失败，请稍后重试。"
}

export function handleApiError(this: (message: string) => void, err: unknown) {
  if (isUnauthorizedApiError(err)) return
  this(getApiErrorMessage(err))
}

function getApiErrorStatus(error: unknown) {
  return error instanceof AxiosError ? error.response?.status : undefined
}

export function isUnauthorizedApiError(error: unknown) {
  return getApiErrorStatus(error) === 401
}

export function isForbiddenApiError(error: unknown) {
  return getApiErrorStatus(error) === 403
}
