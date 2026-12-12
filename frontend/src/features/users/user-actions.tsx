import { EllipsisVertical, KeyRound, Pencil, Trash2 } from "lucide-react"
import { useRef, useState } from "react"
import type { UserPublic } from "@/client"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChangeUserPasswordForm } from "./dialogs/change-user-password-form"
import { DeleteUserConfirmation } from "./dialogs/delete-user-confirmation"
import { EditUserForm } from "./dialogs/edit-user-form"

type Action = "edit" | "password" | "delete"

export function UserActions({
  user,
  isCurrentUser,
}: {
  user: UserPublic
  isCurrentUser: boolean
}) {
  const [action, setAction] = useState<Action | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = () => setAction(null)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={trigger} variant="ghost" size="icon-sm">
            <EllipsisVertical />
            <span className="sr-only">打开用户操作</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            if (action) event.preventDefault()
          }}
        >
          <DropdownMenuItem onSelect={() => setAction("edit")}>
            <Pencil />
            编辑用户
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAction("password")}>
            <KeyRound />
            修改密码
          </DropdownMenuItem>
          {!isCurrentUser && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setAction("delete")}
            >
              <Trash2 />
              删除用户
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <DialogContent
          className={
            action === "delete"
              ? "sm:max-w-md"
              : "max-h-[90dvh] overflow-y-auto sm:max-w-lg"
          }
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            trigger.current?.focus()
          }}
        >
          {action === "edit" && <EditUserForm user={user} onClose={close} />}
          {action === "password" && (
            <ChangeUserPasswordForm user={user} onClose={close} />
          )}
          {action === "delete" && (
            <DeleteUserConfirmation userId={user.id} onClose={close} />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
