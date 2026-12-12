import {
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
  useFormState,
} from "react-hook-form"
import { FieldError } from "@/components/ui/field"
import { getApiIssues } from "@/lib/api-error"

export function formErrorHandler<T extends FieldValues>(
  form: UseFormReturn<T>,
) {
  return (error: unknown) => {
    const fields = Object.keys(form.getValues())
    const seen = new Set<string>()
    for (const { field, message } of getApiIssues(error)) {
      // Only registered, top-level fields can be targets for API errors.
      if (!field || !fields.includes(field)) {
        form.setError("root.server", { type: "server", message })
        continue
      }
      if (seen.has(field)) continue
      form.setError(
        field as FieldPath<T>,
        { type: "server", message },
        { shouldFocus: seen.size === 0 },
      )
      seen.add(field)
    }
  }
}

export function FormError() {
  const { errors } = useFormState()
  return <FieldError>{errors.root?.server?.message}</FieldError>
}
