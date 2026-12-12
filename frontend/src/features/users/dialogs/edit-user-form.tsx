import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"
import type { UserPublic, UserUpdate } from "@/client"
import { formErrorHandler } from "@/components/controls/form-error"
import { showSuccessToast } from "@/lib/toast"
import { useUpdateUser } from "../use-update-user"
import { updateUserSchema } from "../user-form-schema"
import { PermissionFields, UserTextField } from "./user-fields"
import { UserForm } from "./user-form"

export function EditUserForm({
  user,
  onClose,
}: {
  user: UserPublic
  onClose: () => void
}) {
  const mutation = useUpdateUser(user.id)
  const form = useForm({
    resolver: zodResolver(updateUserSchema),
    mode: "onBlur",
    defaultValues: {
      email: user.email,
      full_name: user.full_name ?? "",
      is_superuser: user.is_superuser ?? false,
      is_active: user.is_active ?? true,
    },
  })
  const onSubmit = (data: z.infer<typeof updateUserSchema>) => {
    const patch: UserUpdate = {}
    const initial = form.formState.defaultValues
    if (data.email !== initial?.email) patch.email = data.email
    if (data.full_name !== initial?.full_name)
      patch.full_name = data.full_name || null
    if (data.is_superuser !== initial?.is_superuser)
      patch.is_superuser = data.is_superuser
    if (data.is_active !== initial?.is_active) patch.is_active = data.is_active
    if (!Object.keys(patch).length) return onClose()
    mutation.mutate(patch, {
      onSuccess: () => {
        showSuccessToast("用户更新成功")
        onClose()
      },
      onError: formErrorHandler(form),
    })
  }
  return (
    <UserForm
      title="编辑用户"
      description="更新账号信息和访问权限。"
      form={form}
      pending={mutation.isPending}
      onSubmit={onSubmit}
    >
      <UserTextField name="email" label="邮箱" />
      <UserTextField name="full_name" label="姓名" />
      <PermissionFields />
    </UserForm>
  )
}
