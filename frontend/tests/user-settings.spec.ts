import { expect, type Page, test } from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { randomEmail, randomPassword } from "./utils/random"
import { logInUser, logOutUser } from "./utils/user"
import { createUser } from "./utils/user-api"

const settingsSections = ["我的资料", "密码", "危险操作"]

test("the guard, dashboard and settings share a fresh current user", async ({
  page,
}) => {
  let reads = 0
  page.on("request", (request) => {
    if (
      request.method() === "GET" &&
      request.url().endsWith("/api/v1/users/me")
    )
      reads++
  })
  await openAccountSettingsDialog(page)
  await page.getByRole("button", { name: "密码" }).click()
  await page.getByRole("button", { name: "我的资料" }).click()
  await expect(page.getByRole("button", { name: "编辑" })).toBeVisible()
  expect(reads).toBe(1)
})

async function openAccountSettingsDialog(page: Page) {
  await page.goto("/")
  await expect(page.getByText("账号", { exact: true })).toBeVisible()
  const sidebarTrigger = page.getByRole("button", { name: "切换侧边栏" })
  if (await sidebarTrigger.isVisible().catch(() => false)) {
    await sidebarTrigger.click()
  }
  await page.getByTestId("user-menu").click()
  await page.getByRole("menuitem", { name: "账号设置" }).click()
  await expect(page.getByRole("dialog", { name: "账号设置" })).toBeVisible()
}

test("Account settings open on the profile with all sections available", async ({
  page,
}) => {
  await openAccountSettingsDialog(page)
  await expect(page.getByRole("menu")).not.toBeVisible()
  await expect(page.getByRole("button", { name: "我的资料" })).toHaveAttribute(
    "data-active",
    "true",
  )
  for (const section of settingsSections) {
    await expect(
      page.getByRole("button", { name: section, exact: true }),
    ).toBeVisible()
  }
})

test("Settings sections can be switched on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openAccountSettingsDialog(page)

  await page.getByRole("combobox").click()
  await page.getByRole("option", { name: "密码" }).click()

  await expect(page.getByRole("heading", { name: "修改密码" })).toBeVisible()
})

test("logout aborts a pending profile update", async ({ page }) => {
  await openAccountSettingsDialog(page)
  await page.route("**/api/v1/users/me", (route) => {
    if (route.request().method() !== "PATCH") return route.continue()
    // Hold the write in the browser until the session ends.
  })
  await page.getByRole("button", { name: "编辑" }).click()
  await page.getByLabel("姓名").fill("Pending update")
  const pending = page.waitForRequest(
    (req) => req.method() === "PATCH" && req.url().endsWith("/api/v1/users/me"),
  )
  await page.getByRole("button", { name: "保存" }).click()
  const request = await pending
  const cancelled = page.waitForEvent("requestfailed", (req) => req === request)
  await page.keyboard.press("Escape")
  await page.getByTestId("user-menu").click()
  await page.getByRole("menuitem", { name: "退出登录" }).click()
  await cancelled
  await expect(page).toHaveURL("/login")
  await expect(page.getByText("用户更新成功")).not.toBeVisible()
})

test.describe("Edit user profile", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test.beforeEach(async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    await createUser({ email, password })
    await logInUser(page, email, password)
    await openAccountSettingsDialog(page)
  })

  test("Edit user name with a valid name", async ({ page }) => {
    const updatedName = "名".repeat(255)

    await page.getByRole("button", { name: "编辑" }).click()
    await page.getByLabel("姓名").fill(updatedName)
    await page.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("用户更新成功")).toBeVisible()
    await expect(
      page.locator("form").getByText(updatedName, { exact: true }),
    ).toBeVisible()
  })

  test("Edit user email with an invalid email shows error", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "编辑" }).click()
    await page.getByLabel("邮箱").fill("")
    await page.keyboard.press("Tab")

    await expect(page.getByText("请输入有效的邮箱地址")).toBeVisible()
  })
})

test.describe("Edit user email", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Edit user email with a valid email", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    const updatedEmail = randomEmail()

    await createUser({ email, password })
    await logInUser(page, email, password)
    await openAccountSettingsDialog(page)

    await page.getByRole("button", { name: "编辑" }).click()
    await page.getByLabel("邮箱").fill(updatedEmail)
    await page.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("用户更新成功")).toBeVisible()
    await expect(
      page.locator("form").getByText(updatedEmail, { exact: true }),
    ).toBeVisible()
  })
})

test.describe("Cancel edit actions", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Cancel restores both name and email when editing again", async ({
    page,
  }) => {
    const email = randomEmail()
    const password = randomPassword()
    const user = await createUser({ email, password })

    await logInUser(page, email, password)
    await openAccountSettingsDialog(page)
    await page.getByRole("button", { name: "编辑" }).click()
    await page.getByLabel("姓名").fill("Unsaved name")
    await page.getByLabel("邮箱").fill(randomEmail())
    await page.getByRole("button", { name: "取消" }).click()
    await page.getByRole("button", { name: "编辑" }).click()
    await expect(page.getByLabel("姓名")).toHaveValue(user.full_name ?? "")
    await expect(page.getByLabel("邮箱")).toHaveValue(email)
  })
})

test.describe("Change password", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Update password successfully", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    const newPassword = randomPassword()

    await createUser({ email, password })
    await logInUser(page, email, password)

    await openAccountSettingsDialog(page)
    await page.getByRole("button", { name: "密码" }).click()
    await page.getByLabel("当前密码").fill(password)
    await page.getByLabel("新密码", { exact: true }).fill(newPassword)
    await page.getByLabel("确认密码").fill(newPassword)
    const request = page.waitForRequest("**/api/v1/users/me/password")
    await page.getByRole("button", { name: "更新密码" }).click()
    expect((await request).postDataJSON()).toEqual({
      current_password: password,
      new_password: newPassword,
    })

    await expect(page.getByText("密码更新成功")).toBeVisible()

    await logOutUser(page)
    await logInUser(page, email, newPassword)
  })
})

test.describe("Change password validation", () => {
  test.use({ storageState: { cookies: [], origins: [] } })
  const password = randomPassword()

  test.beforeEach(async ({ page }) => {
    const email = randomEmail()
    await createUser({ email, password })
    await logInUser(page, email, password)
    await openAccountSettingsDialog(page)
    await page.getByRole("button", { name: "密码" }).click()
  })

  test("Update password with weak passwords", async ({ page }) => {
    const weakPassword = "weak"

    await page.getByLabel("当前密码").fill(password)
    await page.getByLabel("新密码", { exact: true }).fill(weakPassword)
    await page.getByLabel("确认密码").fill(weakPassword)
    await page.getByRole("button", { name: "更新密码" }).click()

    await expect(page.getByText("密码至少需要 8 个字符")).toBeVisible()
  })

  test("New password and confirmation password do not match", async ({
    page,
  }) => {
    await page.getByLabel("当前密码").fill(password)
    await page.getByLabel("新密码", { exact: true }).fill(randomPassword())
    await page.getByLabel("确认密码").fill(randomPassword())
    await page.getByRole("button", { name: "更新密码" }).click()

    await expect(page.getByText("两次输入的密码不一致")).toBeVisible()
  })

  test("Current password and new password are the same", async ({ page }) => {
    await page.getByLabel("当前密码").fill(password)
    await page.getByLabel("新密码", { exact: true }).fill(password)
    await page.getByLabel("确认密码").fill(password)
    await page.getByRole("button", { name: "更新密码" }).click()

    await expect(
      page.getByLabel("新密码", { exact: true }),
    ).toHaveAccessibleDescription("新密码不能与当前密码相同")
  })
})

test("User can switch between theme modes", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByTestId("theme-button")).toBeVisible()
  await page.getByTestId("theme-button").click()
  await page.getByRole("menuitem", { name: "深色" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)

  await expect(page.getByTestId("dark-mode")).not.toBeVisible()

  await page.getByTestId("theme-button").click()
  await page.getByRole("menuitem", { name: "浅色" }).click()
  await expect(page.locator("html")).toHaveClass(/light/)
})

test("Selected mode is preserved across sessions", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/")
  await page.getByTestId("theme-button").click()
  await page.getByRole("menuitem", { name: "深色" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await logOutUser(page)
  await logInUser(page, firstSuperuser, firstSuperuserPassword)
  await expect(page.locator("html")).toHaveClass(/dark/)
})
