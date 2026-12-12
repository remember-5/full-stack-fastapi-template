import { z } from "zod"

export const emailSchema = z
  .email("请输入有效的邮箱地址")
  .max(255, "邮箱最多 255 个字符")

// Pydantic counts Unicode code points, not UTF-16 code units.
const fullNameSchema = z
  .string()
  .refine((name) => [...name].length <= 255, "姓名最多 255 个字符")
export const passwordSchema = z
  .string()
  .min(1, "请输入密码")
  .refine((password) => [...password].length >= 8, "密码至少需要 8 个字符")
  .refine((password) => [...password].length <= 128, "密码最多 128 个字符")

const confirmation = z.string().min(1, "请确认密码")
const mismatch = { message: "两次输入的密码不一致", path: ["confirm_password"] }

export const confirmedPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm_password: confirmation,
  })
  .refine((data) => data.password === data.confirm_password, mismatch)

export const newPasswordSchema = z
  .object({
    new_password: passwordSchema,
    confirm_password: confirmation,
  })
  .refine((data) => data.new_password === data.confirm_password, mismatch)

export const profileSchema = z.object({
  email: emailSchema,
  full_name: fullNameSchema,
})

const accountSchema = confirmedPasswordSchema.safeExtend({
  ...profileSchema.shape,
  username: z
    .string()
    .min(3, "用户名至少需要 3 个字符")
    .max(50, "用户名最多 50 个字符")
    .regex(/^[a-z0-9_]+$/, "用户名只能包含小写字母、数字和下划线"),
})

export const signUpSchema = accountSchema.safeExtend({
  full_name: fullNameSchema.trim().min(1, "请输入姓名"),
})

const permissions = { is_superuser: z.boolean(), is_active: z.boolean() }
export const createUserSchema = accountSchema.safeExtend(permissions)
export const updateUserSchema = profileSchema.extend(permissions)
