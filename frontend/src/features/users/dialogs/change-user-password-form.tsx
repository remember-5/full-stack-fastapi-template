import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { UserPublic } from "@/client"
import { formErrorHandler } from "@/components/controls/form-error"
import { showSuccessToast } from "@/lib/toast"
import { useUpdateUser } from "../use-update-user"
import { confirmedPasswordSchema } from "../user-form-schema"
import { PasswordFields } from "./user-fields"
import { UserForm } from "./user-form"

export function ChangeUserPasswordForm({
  user,
  onClose,
}: {
  user: UserPublic
  onClose: () => void
}) {
  const mutation = useUpdateUser(user.id)
  const form = useForm({
    resolver: zodResolver(confirmedPasswordSchema),
    mode: "onBlur",
    defaultValues: { password: "", confirm_password: "" },
  })
  return (
    <UserForm
      title="修改密码"
      description={`为 ${user.email} 设置新密码。`}
      submitLabel="更新密码"
      form={form}
      pending={mutation.isPending}
      onSubmit={({ password }) =>
        mutation.mutate(
          { password },
          {
            onSuccess: () => {
              showSuccessToast("密码更新成功")
              onClose()
            },
            onError: formErrorHandler(form),
          },
        )
      }
    >
      <PasswordFields label="新密码" />
    </UserForm>
  )
}
