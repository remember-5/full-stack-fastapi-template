import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { Link as RouterLink, useNavigate } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import { loginResetPassword, type NewPassword } from "@/client"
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
import { newPasswordSchema } from "@/features/users/user-form-schema"
import { showSuccessToast } from "@/lib/toast"

type FormData = z.infer<typeof newPasswordSchema>

export function ResetPasswordPage({ token }: { token: string }) {
  const navigate = useNavigate()

  const form = useForm<FormData>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      new_password: "",
      confirm_password: "",
    },
  })

  const mutation = useMutation({
    mutationFn: (data: NewPassword) =>
      loginResetPassword({ newPassword: data }),
    onSuccess: () => {
      showSuccessToast("密码已更新")
      form.reset()
      navigate({ to: "/login" })
    },
    onError: formErrorHandler(form),
  })

  const onSubmit = (data: FormData) => {
    if (mutation.isPending) return
    mutation.mutate({ new_password: data.new_password, token })
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">重置密码</CardTitle>
          <CardDescription>为你的账号设置一个新密码。</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
              <FieldGroup>
                <FormField
                  control={form.control}
                  name="new_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>新密码</FormLabel>
                      <FormControl>
                        <PasswordInput {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirm_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>确认密码</FormLabel>
                      <FormControl>
                        <PasswordInput {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormError />
                <Field>
                  <LoadingButton type="submit" loading={mutation.isPending}>
                    重置密码
                  </LoadingButton>
                  <FieldDescription className="text-center">
                    想起密码了？ <RouterLink to="/login">登录</RouterLink>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
