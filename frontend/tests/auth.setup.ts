import { test as setup } from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { logInUser } from "./utils/user"

const authFile = "playwright/.auth/user.json"

setup("authenticate", async ({ page }) => {
  await logInUser(page, firstSuperuser, firstSuperuserPassword)
  await page.context().storageState({ path: authFile })
})
