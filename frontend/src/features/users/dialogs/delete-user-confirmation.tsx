import { useMutation, useQueryClient } from "@tanstack/react-query"
import { usersDeleteUser } from "@/client"
import { LoadingButton } from "@/components/controls/loading-button"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { showApiErrorToast, showSuccessToast } from "@/lib/toast"
import { invalidateUserLists } from "../user-queries"

export function DeleteUserConfirmation({
  userId,
  onClose,
}: {
  userId: string
  onClose: () => void
}) {
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => usersDeleteUser({ user_id: userId }),
    onSuccess: () => {
      void invalidateUserLists(client)
      showSuccessToast("用户已删除")
    },
    onError: showApiErrorToast,
  })
  return (
    <>
      <DialogHeader>
        <DialogTitle>删除用户</DialogTitle>
        <DialogDescription>
          该用户将被永久删除，此操作无法撤销。
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={mutation.isPending}>
            取消
          </Button>
        </DialogClose>
        <LoadingButton
          type="button"
          variant="destructive"
          loading={mutation.isPending}
          onClick={() => mutation.mutate(undefined, { onSuccess: onClose })}
        >
          删除
        </LoadingButton>
      </DialogFooter>
    </>
  )
}
