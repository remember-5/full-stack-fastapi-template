import { type ErrorComponentProps, Link } from "@tanstack/react-router"
import { Button } from "@/components/ui/button"
import { isForbiddenApiError } from "@/lib/api-error"

const ErrorComponent = ({ error }: ErrorComponentProps) => {
  const forbidden = isForbiddenApiError(error)
  return (
    <div
      className="flex min-h-screen items-center justify-center flex-col p-4"
      data-testid="error-component"
    >
      <div className="flex items-center z-10">
        <div className="flex flex-col ml-4 items-center justify-center p-4">
          <span className="text-6xl md:text-8xl font-bold leading-none mb-4">
            {forbidden ? "无权访问" : "出错了"}
          </span>
          {!forbidden && (
            <span className="text-2xl font-bold mb-2">请稍后重试</span>
          )}
        </div>
      </div>

      <p className="text-lg text-muted-foreground mb-4 text-center z-10">
        {forbidden ? "您没有权限访问此页面。" : "页面发生异常，请稍后再试。"}
      </p>
      <Link to="/">
        <Button>返回首页</Button>
      </Link>
    </div>
  )
}

export default ErrorComponent
