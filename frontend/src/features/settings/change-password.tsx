import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import { type UpdatePassword, usersUpdatePasswordMe } from "@/client"
import { FormError, formErrorHandler } from "@/components/controls/form-error"
import { LoadingButton } from "@/components/controls/loading-button"
import { PasswordInput } from "@/components/controls/password-input"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { currentUserQuery } from "@/features/auth/current-user"
import {
  newPasswordSchema,
  passwordSchema,
} from "@/features/users/user-form-schema"
import { showSuccessToast } from "@/lib/toast"

const formSchema = newPasswordSchema.safeExtend({
  current_password: passwordSchema,
})

type FormData = z.infer<typeof formSchema>

const ChangePassword = () => {
  const queryClient = useQueryClient()
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onSubmit",
    criteriaMode: "all",
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  })

  const mutation = useMutation({
    mutationFn: (data: UpdatePassword) =>
      usersUpdatePasswordMe({ updatePassword: data }),
    onSuccess: () => {
      // This endpoint only returns a message; the dashboard displays updated_at.
      void queryClient.invalidateQueries({
        queryKey: currentUserQuery.queryKey,
      })
      showSuccessToast("密码更新成功")
      form.reset()
    },
    onError: formErrorHandler(form),
  })

  const onSubmit = ({ current_password, new_password }: FormData) => {
    mutation.mutate({ current_password, new_password })
  }

  return (
    <div className="max-w-md">
      <div className="mb-4">
        <h3 className="font-semibold">修改密码</h3>
        <p className="text-sm text-muted-foreground">
          密码长度为 8 至 128 个字符。
        </p>
      </div>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormField
            control={form.control}
            name="current_password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>当前密码</FormLabel>
                <FormControl>
                  <PasswordInput
                    placeholder="••••••••"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="new_password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>新密码</FormLabel>
                <FormControl>
                  <PasswordInput
                    placeholder="••••••••"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirm_password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>确认密码</FormLabel>
                <FormControl>
                  <PasswordInput
                    placeholder="••••••••"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormError />
          <LoadingButton
            type="submit"
            loading={mutation.isPending}
            className="self-start"
          >
            更新密码
          </LoadingButton>
        </form>
      </Form>
    </div>
  )
}

export default ChangePassword
