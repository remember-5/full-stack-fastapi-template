import { expect, type Page, test } from "@playwright/test"

import { randomEmail, randomPassword, randomUsername } from "./utils/random"

test.use({ storageState: { cookies: [], origins: [] } })

const fillForm = async (
  page: Page,
  full_name: string,
  email: string,
  username: string,
  password: string,
  confirm_password: string,
) => {
  await page.getByLabel("姓名").fill(full_name)
  await page.getByLabel("邮箱").fill(email)
  await page.getByLabel("用户名").fill(username)
  await page.getByLabel("密码", { exact: true }).fill(password)
  await page.getByLabel("确认密码").fill(confirm_password)
}

test("Sign-up form starts empty and links to login", async ({ page }) => {
  await page.goto("/signup")
  for (const label of ["姓名", "邮箱", "用户名", "密码", "确认密码"]) {
    const input = page.getByLabel(label, { exact: true })
    await expect(input).toBeVisible()
    await expect(input).toHaveValue("")
    await expect(input).toBeEditable()
  }
  await expect(page.getByRole("button", { name: "注册" })).toBeVisible()
  const link = page.getByRole("link", { name: "登录" })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute("href", "/login")
})

test("Sign up with valid name, email, and password", async ({ page }) => {
  const full_name = "Test User"
  const email = randomEmail()
  const username = randomUsername()
  const password = randomPassword()

  await page.goto("/signup")
  await fillForm(page, full_name, email, username, password, password)
  const request = page.waitForRequest("**/api/v1/users/signup")
  await page.getByRole("button", { name: "注册" }).click()
  expect((await request).postDataJSON()).toEqual({
    full_name,
    email,
    username,
    password,
  })
  await expect(page).toHaveURL("/login")
})

test("422 errors describe each affected input and allow correction", async ({
  page,
}) => {
  await page.route(
    "**/api/v1/users/signup",
    (route) =>
      route.fulfill({
        status: 422,
        json: {
          detail: [
            {
              loc: ["body", "email"],
              msg: "邮箱域名无效",
              type: "value_error",
            },
            {
              loc: ["body", "username"],
              msg: "用户名不可用",
              type: "value_error",
            },
          ],
        },
      }),
    { times: 1 },
  )
  await page.goto("/signup")
  const password = randomPassword()
  await fillForm(
    page,
    "Test User",
    randomEmail(),
    randomUsername(),
    password,
    password,
  )
  await page.getByRole("button", { name: "注册" }).click()
  const email = page.getByLabel("邮箱")
  const username = page.getByLabel("用户名")
  await expect(email).toHaveAccessibleDescription("邮箱域名无效")
  await expect(username).toHaveAccessibleDescription("用户名不可用")
  await expect(email).toBeFocused()
  await email.fill(randomEmail())
  await username.fill(randomUsername())
  await page.getByRole("button", { name: "注册" }).click()
  await expect(page).toHaveURL("/login")
})

test("username conflicts use the business code even if the detail changes", async ({
  page,
}) => {
  await page.route("**/api/v1/users/signup", (route) =>
    route.fulfill({
      status: 409,
      json: { code: "USER_USERNAME_EXISTS", detail: "Username taken" },
    }),
  )
  await page.goto("/signup")
  const password = randomPassword()
  await fillForm(
    page,
    "Test User",
    randomEmail(),
    randomUsername(),
    password,
    password,
  )
  await page.getByRole("button", { name: "注册" }).click()
  await expect(page.getByLabel("用户名")).toHaveAccessibleDescription(
    "该用户名已被使用",
  )
})

test("registration enforces name and password length limits", async ({
  page,
}) => {
  await page.goto("/signup")
  const password = "p".repeat(129)
  await fillForm(
    page,
    "名".repeat(256),
    randomEmail(),
    randomUsername(),
    password,
    password,
  )
  await page.getByLabel("确认密码").blur()
  await expect(page.getByText("姓名最多 255 个字符")).toBeVisible()
  await expect(page.getByText("密码最多 128 个字符")).toBeVisible()
})

test("Sign up with invalid email", async ({ page }) => {
  await page.goto("/signup")

  await fillForm(
    page,
    "Playwright Test",
    "invalid-email",
    randomUsername(),
    "changethis",
    "changethis",
  )
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByText("请输入有效的邮箱地址")).toBeVisible()
})

test("Sign up with existing email", async ({ page }) => {
  const fullName = "Test User"
  const email = randomEmail()
  const username = randomUsername()
  const password = randomPassword()

  await page.goto("/signup")

  await fillForm(page, fullName, email, username, password, password)
  await page.getByRole("button", { name: "注册" }).click()
  await page.waitForURL("/login")

  await page.goto("/signup")

  await fillForm(page, fullName, email, randomUsername(), password, password)
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByLabel("邮箱")).toHaveAccessibleDescription(
    "该邮箱已被注册",
  )
})

test("Sign up with weak password", async ({ page }) => {
  const fullName = "Test User"
  const email = randomEmail()
  const username = randomUsername()
  const password = "weak"

  await page.goto("/signup")

  await fillForm(page, fullName, email, username, password, password)
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByText("密码至少需要 8 个字符")).toBeVisible()
})

test("Sign up with mismatched passwords", async ({ page }) => {
  const fullName = "Test User"
  const email = randomEmail()
  const username = randomUsername()
  const password = randomPassword()
  const password2 = randomPassword()

  await page.goto("/signup")

  await fillForm(page, fullName, email, username, password, password2)
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByText("两次输入的密码不一致")).toBeVisible()
})

test("Sign up with missing full name", async ({ page }) => {
  const fullName = ""
  const email = randomEmail()
  const username = randomUsername()
  const password = randomPassword()

  await page.goto("/signup")

  await fillForm(page, fullName, email, username, password, password)
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByText("请输入姓名")).toBeVisible()
})

test("Sign up with missing email", async ({ page }) => {
  const fullName = "Test User"
  const email = ""
  const username = randomUsername()
  const password = randomPassword()

  await page.goto("/signup")

  await fillForm(page, fullName, email, username, password, password)
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByText("请输入有效的邮箱地址")).toBeVisible()
})

test("Sign up with missing password", async ({ page }) => {
  const fullName = ""
  const email = randomEmail()
  const username = randomUsername()
  const password = ""

  await page.goto("/signup")

  await fillForm(page, fullName, email, username, password, password)
  await page.getByRole("button", { name: "注册" }).click()

  await expect(page.getByText("请输入密码")).toBeVisible()
})
