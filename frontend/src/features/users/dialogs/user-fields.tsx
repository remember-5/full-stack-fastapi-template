import { useFormContext } from "react-hook-form"
import type { z } from "zod"
import { PasswordInput } from "@/components/controls/password-input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import type {
  confirmedPasswordSchema,
  createUserSchema,
  updateUserSchema,
} from "../user-form-schema"

export function UserTextField({
  name,
  label,
  placeholder = label,
}: {
  name: "email" | "username" | "full_name"
  label: string
  placeholder?: string
}) {
  const { control } = useFormContext<z.infer<typeof createUserSchema>>()
  const required = name !== "full_name"
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            {label}
            {required && <span className="text-destructive"> *</span>}
          </FormLabel>
          <FormControl>
            <Input
              {...field}
              type={name === "email" ? "email" : "text"}
              required={required}
              placeholder={placeholder}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

export function PasswordFields({ label }: { label: string }) {
  const { control } = useFormContext<z.infer<typeof confirmedPasswordSchema>>()
  return (["password", "confirm_password"] as const).map((name) => {
    const title = name === "password" ? label : "确认密码"
    return (
      <FormField
        key={name}
        control={control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {title}
              <span className="text-destructive"> *</span>
            </FormLabel>
            <FormControl>
              <PasswordInput
                {...field}
                required
                autoComplete="new-password"
                placeholder={title}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    )
  })
}

const permissions = [
  {
    name: "is_superuser",
    label: "超级用户",
    description: "允许该用户管理其他用户。",
  },
  { name: "is_active", label: "启用账号", description: "允许该用户登录。" },
] as const

export function PermissionFields() {
  const { control } = useFormContext<z.infer<typeof updateUserSchema>>()
  return permissions.map(({ name, label, description }) => (
    <FormField
      key={name}
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex items-start gap-3 rounded-md border p-3">
          <FormControl>
            <Checkbox
              ref={field.ref}
              name={field.name}
              checked={field.value}
              onBlur={field.onBlur}
              onCheckedChange={field.onChange}
            />
          </FormControl>
          <div className="grid gap-1.5 leading-none">
            <FormLabel>{label}</FormLabel>
            <FormDescription>{description}</FormDescription>
            <FormMessage />
          </div>
        </FormItem>
      )}
    />
  ))
}
