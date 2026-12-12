import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from "@playwright/test"
import { waitForEmailHtml } from "./utils/mailpit"
import { randomEmail, randomPassword } from "./utils/random"
import { logInUser, signUpNewUser } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

async function openResetEmail(
  page: Page,
  request: APIRequestContext,
  email: string,
) {
  const html = await waitForEmailHtml({ request, recipient: email })
  await page.setContent(html)
  const href = await page
    .locator('a[href*="/reset-password?token="]')
    .first()
    .getAttribute("href")
  if (!href) throw new Error("Password recovery email has no reset link")
  const link = new URL(href)
  // Use the configured browser target, including Docker and deployed test environments.
  await page.goto(`${link.pathname}${link.search}`)
}

test("Password recovery starts with an empty email field", async ({ page }) => {
  await page.goto("/recover-password")

  await expect(page.getByText("找回密码")).toBeVisible()
  const email = page.getByLabel("邮箱")
  await expect(email).toBeVisible()
  await expect(email).toHaveValue("")
  await expect(email).toBeEditable()
  await expect(page.getByRole("button", { name: "继续" })).toBeVisible()
})

test("User can reset password successfully using the link", async ({
  page,
  request,
}) => {
  const fullName = "Test User"
  const email = randomEmail()
  const password = randomPassword()
  const newPassword = randomPassword()

  // Sign up a new user
  await signUpNewUser(page, fullName, email, password)

  await page.goto("/recover-password")
  await page.getByLabel("邮箱").fill(email)

  await page.getByRole("button", { name: "继续" }).click()

  await openResetEmail(page, request, email)

  await page.getByLabel("新密码", { exact: true }).fill(newPassword)
  await page.getByLabel("确认密码").fill(newPassword)
  await page.getByRole("button", { name: "重置密码" }).click()
  await expect(page.getByText("密码已更新")).toBeVisible()

  // Check if the user is able to login with the new password
  await logInUser(page, email, newPassword)
})

test("Expired or invalid reset link", async ({ page }) => {
  const password = randomPassword()
  const invalidUrl = "/reset-password?token=invalidtoken"

  await page.goto(invalidUrl)

  await page.getByLabel("新密码", { exact: true }).fill(password)
  await page.getByLabel("确认密码").fill(password)
  await page.getByRole("button", { name: "重置密码" }).click()

  await expect(page.getByText("重置链接无效或已过期")).toBeVisible()
})

test("validation errors for hidden reset tokens stay visible on the form", async ({
  page,
}) => {
  await page.route("**/api/v1/reset-password/", (route) =>
    route.fulfill({
      status: 422,
      json: {
        detail: [
          {
            loc: ["body", "token"],
            type: "value_error",
            msg: "重置链接有误",
            input: "private-token",
          },
        ],
      },
    }),
  )
  const password = randomPassword()
  await page.goto("/reset-password?token=invalidtoken")
  await page.getByLabel("新密码", { exact: true }).fill(password)
  await page.getByLabel("确认密码").fill(password)
  await page.getByRole("button", { name: "重置密码" }).click()
  await expect(page.getByRole("alert")).toHaveText("重置链接有误")
  await expect(page.getByText("private-token")).not.toBeVisible()
})

test("Weak new password validation", async ({ page }) => {
  const weakPassword = "123"
  await page.goto("/reset-password?token=test-token")
  await page.getByLabel("新密码", { exact: true }).fill(weakPassword)
  await page.getByLabel("确认密码").fill(weakPassword)
  await page.getByRole("button", { name: "重置密码" }).click()

  await expect(page.getByText("密码至少需要 8 个字符")).toBeVisible()
})
