import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Link as RouterLink, useNavigate } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  type BodyLoginLoginAccessToken as AccessToken,
  loginLoginAccessToken,
} from "@/client"
import { FormError, formErrorHandler } from "@/components/controls/form-error"
import { LoadingButton } from "@/components/controls/loading-button"
import { PasswordInput } from "@/components/controls/password-input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { authController } from "@/features/auth/auth-controller"
import type { LoginRedirect } from "@/features/auth/login-redirect"
import { emailSchema, passwordSchema } from "@/features/users/user-form-schema"
import { unwrapData } from "@/lib/api-client"

const formSchema = z.object({
  username: emailSchema,
  password: passwordSchema,
}) satisfies z.ZodType<AccessToken>

type FormData = z.infer<typeof formSchema>

export function LoginPage({ redirectTo }: { redirectTo: LoginRedirect }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      username: "",
      password: "",
    },
  })

  const loginMutation = useMutation({
    mutationFn: async (data: AccessToken) =>
      unwrapData(
        await loginLoginAccessToken({ bodyLoginLoginAccessToken: data }),
      ),
    onSuccess: ({ access_token }) => {
      authController.startSession(queryClient, access_token)
      void navigate({ ...redirectTo, replace: true })
    },
    onError: formErrorHandler(form),
  })

  const onSubmit = (data: FormData) => {
    if (loginMutation.isPending) return
    loginMutation.mutate(data)
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">欢迎回来</CardTitle>
        <CardDescription>使用邮箱账号登录</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>邮箱</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入邮箱" type="email" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center">
                      <FormLabel>密码</FormLabel>
                      <RouterLink
                        to="/recover-password"
                        className="ml-auto text-sm underline-offset-4 hover:underline"
                      >
                        忘记密码？
                      </RouterLink>
                    </div>
                    <FormControl>
                      <PasswordInput {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormError />
              <Field>
                <LoadingButton type="submit" loading={loginMutation.isPending}>
                  登录
                </LoadingButton>
                <FieldDescription className="text-center">
                  还没有账号？ <RouterLink to="/signup">注册</RouterLink>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
