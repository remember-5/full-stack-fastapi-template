import {
  expect,
  type Locator,
  type Page,
  type Route,
  test,
} from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { randomEmail, randomPassword, randomUsername } from "./utils/random"
import { logInUser } from "./utils/user"
import { createUser } from "./utils/user-api"

async function openCreateUserDialog(page: Page) {
  await page.getByRole("button", { name: "添加用户" }).click()
  return page.getByRole("dialog")
}

async function fillCreateUserDialog(
  dialog: Locator,
  {
    email,
    username,
    password,
    fullName,
  }: {
    email: string
    username: string
    password: string
    fullName?: string
  },
) {
  await dialog.getByLabel("邮箱").fill(email)
  await dialog.getByLabel("用户名").fill(username)
  if (fullName !== undefined) {
    await dialog.getByLabel("姓名").fill(fullName)
  }
  await dialog.getByLabel(/^密码/).fill(password)
  await dialog.getByLabel("确认密码").fill(password)
}

test("Admin page is accessible and shows correct title", async ({ page }) => {
  await page.goto("/admin")
  await expect(page).toHaveTitle("用户 - FastAPI Template")
  await expect(page.getByRole("button", { name: "添加用户" })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "搜索用户名" })).toBeVisible()
})

test.describe("Admin user management", () => {
  test("a rejected write does not reload the list; a successful retry refreshes it once", async ({
    page,
  }) => {
    let reads = 0
    await page.route("**/api/v1/users/?*", (route) => {
      reads++
      return route.fulfill({ json: { count: 0, data: [] } })
    })
    await page.goto("/admin")
    await expect(page.getByText("暂无用户。")).toBeVisible()
    const before = reads
    await page.route(
      "**/api/v1/users/",
      (route) =>
        route.fulfill({
          status: 409,
          json: { code: "USER_EMAIL_EXISTS" },
        }),
      { times: 1 },
    )
    const dialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(dialog, {
      email: randomEmail(),
      username: randomUsername(),
      password: randomPassword(),
    })
    const save = dialog.getByRole("button", { name: "保存" })
    await save.click()
    await expect(dialog.getByText("该邮箱已被注册")).toBeVisible()
    await dialog.getByLabel("邮箱").fill(randomEmail())
    expect(reads).toBe(before)
    const refresh = page.waitForResponse("**/api/v1/users/?*")
    await save.click()
    await refresh
    await expect(dialog).not.toBeVisible()
    expect(reads).toBe(before + 1)
  })

  test("editing my own account updates the sidebar and losing admin access leaves the list", async ({
    page,
  }) => {
    let user = {
      id: "self",
      email: "admin@example.com",
      username: "admin",
      full_name: "Admin",
      is_active: true,
      is_superuser: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    }
    await page.route("**/api/v1/users/me", (route) =>
      route.fulfill({ json: user }),
    )
    await page.route("**/api/v1/users/?*", (route) =>
      route.fulfill({ json: { data: [user], count: 1 } }),
    )
    await page.route("**/api/v1/users/self", (route) => {
      user = { ...user, ...route.request().postDataJSON() }
      return route.fulfill({ json: user })
    })
    await page.goto("/admin")
    const row = page.getByRole("row").filter({ hasText: user.email })
    const dialog = page.getByRole("dialog")
    const edit = async () => {
      await row.getByRole("button").click()
      await page.getByRole("menuitem", { name: "编辑用户" }).click()
    }
    await edit()
    await dialog.getByLabel("姓名").fill("New admin name")
    await dialog.getByRole("button", { name: "保存" }).click()
    await expect(row).toContainText("New admin name")
    await expect(page.getByTestId("user-menu")).toContainText("New admin name")
    await edit()
    await dialog.getByLabel("超级用户").uncheck()
    await dialog.getByRole("button", { name: "保存" }).click()
    await expect(page).toHaveURL("/")
    await expect(
      page.getByRole("link", { name: "用户", exact: true }),
    ).not.toBeVisible()
    await expect(page.getByTestId("user-menu")).toContainText(user.email)
  })

  test("changing another user's password keeps the list and current identity", async ({
    page,
  }) => {
    const email = randomEmail()
    const user = await createUser({ email, password: randomPassword() })
    let reads = 0
    await page.route("**/api/v1/users/?*", (route) => {
      reads++
      return route.fulfill({ json: { data: [user], count: 1 } })
    })
    await page.goto("/admin")
    await page
      .getByRole("row")
      .filter({ hasText: email })
      .getByRole("button")
      .click()
    await page.getByRole("menuitem", { name: "修改密码" }).click()
    const dialog = page.getByRole("dialog")
    const password = randomPassword()
    await dialog.getByLabel("新密码").fill(password)
    await dialog.getByLabel("确认密码").fill(password)
    const before = reads
    await dialog.getByRole("button", { name: "更新密码" }).click()
    await expect(page.getByText("密码更新成功")).toBeVisible()
    await expect(dialog).not.toBeVisible()
    await expect(page.getByTestId("user-menu")).toContainText(firstSuperuser)
    expect(reads).toBe(before)
  })

  test("Create a new user successfully", async ({ page }) => {
    await page.goto("/admin")

    const email = randomEmail()
    const username = randomUsername()
    const password = randomPassword()
    const fullName = "Test User Admin"

    const dialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(dialog, { email, username, password, fullName })
    await dialog.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("用户创建成功")).toBeVisible()

    await expect(page.getByRole("dialog")).not.toBeVisible()

    const userRow = page.getByRole("row").filter({ hasText: email })
    await expect(userRow).toBeVisible()
    await expect(userRow.getByText(fullName)).toBeVisible()
    await expect(userRow.getByText(username)).toBeVisible()
  })

  test("Create a superuser", async ({ page }) => {
    await page.goto("/admin")

    const email = randomEmail()
    const username = randomUsername()
    const password = randomPassword()

    const dialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(dialog, { email, username, password })
    await dialog.getByLabel("超级用户").check()
    await dialog.getByLabel("启用账号").check()
    await dialog.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("用户创建成功")).toBeVisible()

    await expect(page.getByRole("dialog")).not.toBeVisible()

    const userRow = page.getByRole("row").filter({ hasText: email })
    await expect(userRow.getByText("超级用户")).toBeVisible()
  })

  test("Edit a user successfully", async ({ page }) => {
    await page.goto("/admin")

    const email = randomEmail()
    const username = randomUsername()
    const password = randomPassword()
    const originalName = "Original Name"
    const updatedName = "Updated Name"

    const createDialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(createDialog, {
      email,
      username,
      password,
      fullName: originalName,
    })
    await createDialog.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("用户创建成功")).toBeVisible()
    await expect(page.getByRole("dialog")).not.toBeVisible()

    const userRow = page.getByRole("row").filter({ hasText: email })
    await userRow.getByRole("button").click()

    await page.getByRole("menuitem", { name: "编辑用户" }).click()

    const dialog = page.getByRole("dialog")
    await expect(dialog.getByLabel("用户名")).toHaveCount(0)
    await dialog.getByLabel("姓名").fill(updatedName)
    const patch = page.waitForRequest((req) => req.method() === "PATCH")
    await dialog.getByRole("button", { name: "保存" }).click()
    expect((await patch).postDataJSON()).toEqual({ full_name: updatedName })

    await expect(page.getByText("用户更新成功")).toBeVisible()
    await expect(userRow.getByText(updatedName)).toBeVisible()
  })

  test("Delete a user successfully", async ({ page }) => {
    await page.goto("/admin")

    const email = randomEmail()
    const username = randomUsername()
    const password = randomPassword()

    const dialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(dialog, { email, username, password })
    await dialog.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("用户创建成功")).toBeVisible()

    await expect(page.getByRole("dialog")).not.toBeVisible()

    const userRow = page.getByRole("row").filter({ hasText: email })
    await userRow.getByRole("button").click()

    await page.getByRole("menuitem", { name: "删除用户" }).click()

    await page.getByRole("button", { name: "删除" }).click()

    await expect(page.getByText("用户已删除")).toBeVisible()

    await expect(
      page.getByRole("row").filter({ hasText: email }),
    ).not.toBeVisible()
  })

  test("cancelling user creation discards credentials and validation errors", async ({
    page,
  }) => {
    await page.goto("/admin")

    const dialog = await openCreateUserDialog(page)
    await dialog.getByLabel("邮箱").fill("test@example.com")
    await dialog.getByLabel("用户名").fill("test_user")
    await dialog.getByLabel(/^密码/).fill(randomPassword())
    await dialog.getByLabel("确认密码").fill("mismatched")
    await dialog.getByLabel("确认密码").blur()
    await expect(dialog.getByText("两次输入的密码不一致")).toBeVisible()

    await dialog.getByRole("button", { name: "取消" }).click()

    await expect(page.getByRole("dialog")).not.toBeVisible()
    await openCreateUserDialog(page)
    await expect(dialog.getByLabel(/^密码/)).toHaveValue("")
    await expect(dialog.getByLabel("确认密码")).toHaveValue("")
    await expect(dialog.getByLabel("邮箱")).toHaveValue("")
    await expect(dialog.getByText("两次输入的密码不一致")).not.toBeVisible()
  })

  test("a late create response refreshes the list without closing a new draft", async ({
    page,
  }) => {
    await page.goto("/admin")
    const pending = new Promise<Route>((resolve) => {
      void page.route("**/api/v1/users/", (route) => resolve(route))
    })
    const dialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(dialog, {
      email: randomEmail(),
      username: randomUsername(),
      password: randomPassword(),
    })
    await dialog.getByRole("button", { name: "保存" }).click()
    const request = await pending
    await page.keyboard.press("Escape")
    await expect(dialog).not.toBeVisible()
    await openCreateUserDialog(page)
    const draft = randomEmail()
    await dialog.getByLabel("邮箱").fill(draft)

    const refresh = page.waitForResponse("**/api/v1/users/?*")
    await request.fulfill({ json: {} })
    await refresh
    await expect(dialog).toHaveAttribute("data-state", "open")
    await expect(dialog.getByLabel("邮箱")).toHaveValue(draft)
    await expect(dialog.getByLabel("邮箱")).toBeEditable()
  })

  test("Escape closes the edit dialog and restores keyboard focus to the row", async ({
    page,
  }) => {
    await page.goto("/admin")
    const trigger = page.getByRole("button", { name: "打开用户操作" }).first()
    await trigger.press("Enter")
    await page.getByRole("menuitem", { name: "编辑用户" }).press("Enter")
    const dialog = page.getByRole("dialog", { name: "编辑用户" })
    await expect(dialog.getByLabel("邮箱")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(dialog).not.toBeVisible()
    await expect(trigger).toBeFocused()
  })

  test("Email is required and must be valid", async ({ page }) => {
    await page.goto("/admin")

    const dialog = await openCreateUserDialog(page)

    await dialog.getByLabel("邮箱").fill("invalid-email")
    await dialog.getByLabel("邮箱").blur()

    await expect(page.getByText("请输入有效的邮箱地址")).toBeVisible()
  })

  test("Password must be at least 8 characters", async ({ page }) => {
    await page.goto("/admin")

    const dialog = await openCreateUserDialog(page)

    await dialog.getByLabel("邮箱").fill(randomEmail())
    await dialog.getByLabel("用户名").fill(randomUsername())
    await dialog.getByLabel(/^密码/).fill("short")
    await dialog.getByLabel("确认密码").fill("short")
    await dialog.getByRole("button", { name: "保存" }).click()

    await expect(page.getByText("密码至少需要 8 个字符")).toBeVisible()
  })

  test("Passwords must match", async ({ page }) => {
    await page.goto("/admin")

    const dialog = await openCreateUserDialog(page)

    await dialog.getByLabel("邮箱").fill(randomEmail())
    await dialog.getByLabel("用户名").fill(randomUsername())
    await dialog.getByLabel(/^密码/).fill(randomPassword())
    await dialog.getByLabel("确认密码").fill("different12345")
    await dialog.getByLabel("确认密码").blur()

    await expect(page.getByText("两次输入的密码不一致")).toBeVisible()
  })
})

test.describe("Authenticated API errors", () => {
  const forbidden = {
    status: 403,
    json: { code: "USER_FORBIDDEN", detail: "Insufficient privileges" },
  }
  const unauthorized = { status: 401, json: { code: "AUTH_INVALID_TOKEN" } }

  async function getToken(page: Page) {
    return page.evaluate(() => localStorage.getItem("access_token"))
  }

  async function expectSessionPreserved(page: Page, token: string | null) {
    expect(token).toBeTruthy()
    await expect(page).toHaveURL("/admin")
    expect(await getToken(page)).toBe(token)
    await page.goto("/")
    await expect(page.getByText("账号", { exact: true })).toBeVisible()
  }

  async function expectSessionExpired(page: Page) {
    await page.waitForURL(/\/login/)
    expect(new URL(page.url()).searchParams.get("redirect")).toBe("/admin")
    expect(await getToken(page)).toBeNull()
  }

  async function submitNewUser(page: Page) {
    const dialog = await openCreateUserDialog(page)
    await fillCreateUserDialog(dialog, {
      email: randomEmail(),
      username: randomUsername(),
      password: randomPassword(),
    })
    await dialog.getByRole("button", { name: "保存" }).click()
    return dialog
  }

  test("403 during route loading preserves the session", async ({ page }) => {
    await page.goto("/")
    const token = await getToken(page)
    await page.route("**/api/v1/users/me", (route) => route.fulfill(forbidden))
    await page.goto("/admin")
    await expect(page.getByText("您没有权限访问此页面。")).toBeVisible()
    await page.unroute("**/api/v1/users/me")
    await expectSessionPreserved(page, token)
  })

  test("403 loading the user list preserves the session", async ({ page }) => {
    await page.goto("/")
    const token = await getToken(page)
    let requests = 0
    await page.route("**/api/v1/users/?*", (route) => {
      requests++
      return route.fulfill(forbidden)
    })
    await page.goto("/admin")
    await expect(page.getByRole("alert")).toContainText(
      "您没有权限查看用户列表。",
    )
    expect(requests).toBe(1)
    await expectSessionPreserved(page, token)
  })

  test("403 creating a user preserves the session", async ({ page }) => {
    await page.goto("/admin")
    const token = await getToken(page)
    await page.route("**/api/v1/users/", (route) => route.fulfill(forbidden))
    const dialog = await submitNewUser(page)
    await expect(dialog.getByRole("alert")).toHaveText("您没有权限执行此操作。")
    await expect(dialog).toBeVisible()
    await expectSessionPreserved(page, token)
  })

  test("401 loading the user list clears the session", async ({ page }) => {
    await page.route("**/api/v1/users/?*", (route) =>
      route.fulfill(unauthorized),
    )
    await page.goto("/admin")
    await expectSessionExpired(page)
  })

  test("401 creating a user clears the session", async ({ page }) => {
    await page.goto("/admin")
    await page.route("**/api/v1/users/", (route) => route.fulfill(unauthorized))
    await submitNewUser(page)
    await expectSessionExpired(page)
  })
})

test.describe("Admin page access control", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Non-superuser cannot access admin page", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()

    await createUser({ email, password })
    await logInUser(page, email, password)

    await page.goto("/admin")

    await expect(
      page.getByRole("button", { name: "添加用户" }),
    ).not.toBeVisible()
    await expect(page).not.toHaveURL(/\/admin/)
  })

  test("Superuser can access admin page", async ({ page }) => {
    await logInUser(page, firstSuperuser, firstSuperuserPassword)

    await page.goto("/admin")

    await expect(page.getByRole("button", { name: "添加用户" })).toBeVisible()
  })
})
