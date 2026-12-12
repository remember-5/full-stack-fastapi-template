import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import type { z } from "zod"
import { type UserCreate, usersCreateUser } from "@/client"
import { formErrorHandler } from "@/components/controls/form-error"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { showSuccessToast } from "@/lib/toast"
import { createUserSchema } from "../user-form-schema"
import { invalidateUserLists } from "../user-queries"
import { PasswordFields, PermissionFields, UserTextField } from "./user-fields"
import { UserForm } from "./user-form"

export function CreateUserDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          添加用户
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <CreateUserForm onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function CreateUserForm({ onSuccess }: { onSuccess: () => void }) {
  const queryClient = useQueryClient()
  const form = useForm({
    resolver: zodResolver(createUserSchema),
    mode: "onBlur",
    defaultValues: {
      email: "",
      username: "",
      full_name: "",
      password: "",
      confirm_password: "",
      is_superuser: false,
      is_active: true,
    },
  })
  const mutation = useMutation({
    mutationFn: (userCreate: UserCreate) => usersCreateUser({ userCreate }),
    onSuccess: () => {
      void invalidateUserLists(queryClient)
      showSuccessToast("用户创建成功")
    },
  })
  const onSubmit = (data: z.infer<typeof createUserSchema>) => {
    const { email, username, full_name, password, is_superuser, is_active } =
      data
    mutation.mutate(
      {
        email,
        username,
        full_name: full_name || null,
        password,
        is_superuser,
        is_active,
      },
      { onSuccess, onError: formErrorHandler(form) },
    )
  }

  return (
    <UserForm
      title="添加用户"
      description="创建新账号并设置初始权限。"
      form={form}
      pending={mutation.isPending}
      onSubmit={onSubmit}
    >
      <UserTextField name="email" label="邮箱" />
      <UserTextField name="username" label="用户名" placeholder="zhangsan" />
      <UserTextField name="full_name" label="姓名" />
      <PasswordFields label="密码" />
      <PermissionFields />
    </UserForm>
  )
}
