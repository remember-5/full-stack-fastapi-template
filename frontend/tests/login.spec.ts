import { expect, test } from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { randomPassword } from "./utils/random.ts"
import { logInUser, logOutUser, submitLogin } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

test("Login form starts empty and links to password recovery", async ({
  page,
}) => {
  await page.goto("/login")
  for (const label of ["邮箱", "密码"]) {
    const input = page.getByLabel(label, { exact: true })
    await expect(input).toBeVisible()
    await expect(input).toHaveValue("")
    await expect(input).toBeEditable()
  }
  await expect(page.getByRole("button", { name: "登录" })).toBeVisible()
  const link = page.getByRole("link", { name: "忘记密码？" })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute("href", "/recover-password")
})

test("Log in returns to the requested protected route", async ({ page }) => {
  await page.goto("/admin")
  await page.waitForURL(/\/login/)
  expect(new URL(page.url()).searchParams.get("redirect")).toBe("/admin")

  await submitLogin(page, firstSuperuser, firstSuperuserPassword)

  await page.waitForURL("/admin")
  await expect(page.getByRole("button", { name: "添加用户" })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "搜索用户名" })).toBeVisible()
})

test("Logged-in user cannot access login page", async ({ page }) => {
  await logInUser(page, firstSuperuser, firstSuperuserPassword)
  await page.goto("/login")
  await expect(page).toHaveURL("/")
})

test("Log in with invalid email", async ({ page }) => {
  await page.goto("/login")

  await submitLogin(page, "invalidemail", firstSuperuserPassword)

  await expect(page.getByText("请输入有效的邮箱地址")).toBeVisible()
})

test("Log in with invalid password", async ({ page }) => {
  const password = randomPassword()

  await page.goto("/login")
  await submitLogin(page, firstSuperuser, password)

  await expect(page.getByText("邮箱或密码不正确")).toBeVisible()
})

test("Logout clears the token and blocks protected routes", async ({
  page,
}) => {
  await logInUser(page, firstSuperuser, firstSuperuserPassword)
  await logOutUser(page)
  expect(
    await page.evaluate(() => localStorage.getItem("access_token")),
  ).toBeNull()

  await page.goto("/admin")
  await page.waitForURL(/\/login/)
  expect(new URL(page.url()).searchParams.get("redirect")).toBe("/admin")
})

test("Redirects to /login when token is wrong", async ({ page }) => {
  await page.goto("/")
  await page.evaluate(() => {
    localStorage.setItem("access_token", "invalid_token")
  })
  await page.goto("/admin")
  await page.waitForURL(/\/login/)
  expect(new URL(page.url()).searchParams.get("redirect")).toBe("/admin")
  const token = await page.evaluate(() => localStorage.getItem("access_token"))
  expect(token).toBeNull()
})
