import { expect, type Route, test } from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config"

test("login restores validated admin filters, sorting and pagination", async ({
  page,
}) => {
  await page.route("**/api/v1/users/?*", (route) =>
    route.fulfill({ json: { data: [], count: 50 } }),
  )
  await page.goto("/")
  await page.evaluate(() => localStorage.removeItem("access_token"))
  await page.goto("/admin?page=3&role=user&sort=username&order=asc&extra=bad")
  await page.getByLabel("邮箱").fill(firstSuperuser)
  await page.getByLabel("密码", { exact: true }).fill(firstSuperuserPassword)
  const list = page.waitForRequest("**/api/v1/users/?*")
  await page.getByRole("button", { name: "登录" }).click()
  const query = new URL((await list).url()).searchParams
  expect(query.get("skip")).toBe("20")
  expect(query.get("is_superuser")).toBe("false")
  expect(query.get("sort_by")).toBe("username")
  expect(query.get("sort_order")).toBe("asc")
  expect(new URL(page.url()).searchParams.has("extra")).toBe(false)
})

test("an authenticated login redirect cannot leave the app", async ({
  page,
}) => {
  for (const target of ["//example.org", "https://example.org", "/login"]) {
    await page.goto(`/login?redirect=${encodeURIComponent(target)}`)
    await expect(page).toHaveURL("/")
  }
})

test("switching accounts does not display the previous admin's cached list", async ({
  page,
}) => {
  const account = {
    id: "second",
    email: "second@example.com",
    username: "second",
    is_active: true,
    is_superuser: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  }
  const list = "**/api/v1/users/?*"
  await page.route(list, (route) =>
    route.fulfill({
      json: { count: 1, data: [{ ...account, email: "previous@example.com" }] },
    }),
  )
  await page.goto("/admin")
  const previous = page.getByText("previous@example.com", { exact: true })
  await expect(previous).toBeVisible()
  await page.getByTestId("user-menu").click()
  await page.getByRole("menuitem", { name: "退出登录" }).click()
  await expect(page).toHaveURL("/login")

  // Stay in the same document: a full reload would discard the cache for us.
  await page.route("**/api/v1/login/access-token", (route) =>
    route.fulfill({ json: { access_token: "second-session" } }),
  )
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ json: account }),
  )
  await page.getByLabel("邮箱").fill(account.email)
  await page.getByLabel("密码", { exact: true }).fill("test-password")
  await page.getByRole("button", { name: "登录" }).click()
  await expect(page.getByTestId("user-menu")).toContainText(account.email)
  const pending = new Promise<Route>((resolve) => {
    void page.route(list, (route) => resolve(route))
  })
  await page.getByRole("link", { name: "用户", exact: true }).click()
  const request = await pending
  await expect(page.getByRole("status")).toContainText("正在加载记录")
  await expect(previous).not.toBeVisible()
  await request.fulfill({ json: { data: [], count: 0 } })
})

test("a late 401 cannot clear a newer token", async ({ page }) => {
  await page.route("**/api/v1/users/?*", async (route) => {
    await page.evaluate(() =>
      localStorage.setItem("access_token", "new-session"),
    )
    await route.fulfill({ status: 401, json: { code: "AUTH_INVALID_TOKEN" } })
  })
  await page.goto("/admin")
  await expect(page.getByRole("alert")).toContainText("无法加载用户")
  expect(await page.evaluate(() => localStorage.getItem("access_token"))).toBe(
    "new-session",
  )
})

test("logout in another tab closes the protected page", async ({
  page,
  context,
}) => {
  await page.goto("/admin?role=user")
  await expect(page.getByRole("button", { name: "添加用户" })).toBeVisible()
  const other = await context.newPage()
  await other.goto("/")
  await other.getByTestId("user-menu").click()
  await other.getByRole("menuitem", { name: "退出登录" }).click()
  await expect(page).toHaveURL(/\/login\?/)
  expect(new URL(page.url()).searchParams.get("redirect")).toBe(
    "/admin?role=user",
  )
})
