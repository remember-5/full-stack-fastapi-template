import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { Link as RouterLink } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { loginRecoverPassword } from "@/client"
import { FormError, formErrorHandler } from "@/components/controls/form-error"
import { LoadingButton } from "@/components/controls/loading-button"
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
import { emailSchema } from "@/features/users/user-form-schema"
import { showSuccessToast } from "@/lib/toast"

const formSchema = z.object({
  email: emailSchema,
})

type FormData = z.infer<typeof formSchema>

export function RecoverPasswordPage() {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  })

  const mutation = useMutation({
    mutationFn: ({ email }: FormData) => loginRecoverPassword({ email }),
    onSuccess: () => {
      showSuccessToast("如果该邮箱已注册，我们会发送密码重置邮件。")
      form.reset()
    },
    onError: formErrorHandler(form),
  })

  const onSubmit = (data: FormData) => {
    if (mutation.isPending) return
    mutation.mutate(data)
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">找回密码</CardTitle>
          <CardDescription>输入邮箱，我们会发送重置说明。</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
              <FieldGroup>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>邮箱</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="请输入邮箱"
                          type="email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormError />
                <Field>
                  <LoadingButton type="submit" loading={mutation.isPending}>
                    继续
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
