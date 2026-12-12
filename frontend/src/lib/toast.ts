import { toast } from "sonner"
import { getApiIssues } from "./api-error"

export function showSuccessToast(description: string) {
  toast.success("操作成功", { description })
}

export function showApiErrorToast(error: unknown) {
  const [issue] = getApiIssues(error)
  if (issue) toast.error("操作失败", { description: issue.message })
}
