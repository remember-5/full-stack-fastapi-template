import type { ReactNode } from "react"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { FormError } from "@/components/controls/form-error"
import { LoadingButton } from "@/components/controls/loading-button"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Form } from "@/components/ui/form"

export function UserForm<T extends FieldValues>({
  title,
  description,
  form,
  onSubmit,
  pending,
  submitLabel = "保存",
  children,
}: {
  title: string
  description: string
  form: UseFormReturn<T>
  onSubmit: (values: T) => void
  pending: boolean
  submitLabel?: string
  children: ReactNode
}) {
  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {children}
          <FormError />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={pending}>
              取消
            </Button>
          </DialogClose>
          <LoadingButton type="submit" loading={pending}>
            {submitLabel}
          </LoadingButton>
        </DialogFooter>
      </form>
    </Form>
  )
}
