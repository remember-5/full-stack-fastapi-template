import { AxiosError, isCancel } from "axios"
import type { HttpValidationError } from "@/client"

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

type ApiIssue = { field?: string; message: string }

const businessErrors = new Map<string, ApiIssue>([
  ["AUTH_INVALID_CREDENTIALS", { message: "邮箱或密码不正确" }],
  ["AUTH_INACTIVE_USER", { message: "该账号已停用" }],
  ["USER_NOT_FOUND", { message: "用户不存在" }],
  ["USER_EMAIL_EXISTS", { field: "email", message: "该邮箱已被注册" }],
  ["USER_USERNAME_EXISTS", { field: "username", message: "该用户名已被使用" }],
  [
    "USER_INCORRECT_PASSWORD",
    { field: "current_password", message: "当前密码不正确" },
  ],
  [
    "USER_SAME_PASSWORD",
    { field: "new_password", message: "新密码不能与当前密码相同" },
  ],
])

const invalidForm = { message: "提交信息有误，请检查后重试。" }

function validationIssues({ detail }: HttpValidationError): ApiIssue[] {
  if (!Array.isArray(detail) || !detail.length) return [invalidForm]
  return detail.map((issue) => {
    if (!Array.isArray(issue?.loc) || issue.loc.length !== 2) return invalidForm
    const [source, field] = issue.loc
    if (
      (source !== "body" && source !== "path" && source !== "query") ||
      typeof field !== "string" ||
      typeof issue.msg !== "string" ||
      !issue.msg
    )
      return invalidForm
    return { field, message: issue.msg }
  })
}

export function getApiIssues(error: unknown): ApiIssue[] {
  if (isCancel(error) || isUnauthorizedApiError(error)) return []
  if (isForbiddenApiError(error)) return [{ message: "您没有权限执行此操作。" }]
  const response = error instanceof AxiosError ? error.response : undefined
  if (response && response.status >= 400 && response.status < 500) {
    const { status, data } = response
    if (status === 422) return validationIssues(data ?? {})
    const code = data?.code
    if (status === 400 && code === "AUTH_INVALID_TOKEN")
      return [{ message: "重置链接无效或已过期" }]
    const issue = businessErrors.get(code)
    if (issue) return [issue]
    if (typeof data?.detail === "string" && data.detail)
      return [{ message: data.detail }]
  }
  return [{ message: "操作失败，请稍后重试。" }]
}

function getApiErrorStatus(error: unknown) {
  return error instanceof AxiosError ? error.response?.status : undefined
}

export function isUnauthorizedApiError(error: unknown) {
  return getApiErrorStatus(error) === 401
}

export function isSessionUnauthorized(error: unknown, token: string | null) {
  return (
    !!token &&
    error instanceof AxiosError &&
    isUnauthorizedApiError(error) &&
    error.config?.headers.get("Authorization") === `Bearer ${token}`
  )
}

export function isForbiddenApiError(error: unknown) {
  return getApiErrorStatus(error) === 403
}
