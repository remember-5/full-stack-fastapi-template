import { expect, type Page } from "@playwright/test"
import { randomUsername } from "./random"

export async function signUpNewUser(
  page: Page,
  name: string,
  email: string,
  password: string,
) {
  await page.goto("/signup")

  await page.getByLabel("姓名").fill(name)
  await page.getByLabel("邮箱").fill(email)
  await page.getByLabel("用户名").fill(randomUsername())
  await page.getByLabel("密码", { exact: true }).fill(password)
  await page.getByLabel("确认密码").fill(password)
  await page.getByRole("button", { name: "注册" }).click()
  await expect(page).toHaveURL("/login")
}

export async function submitLogin(page: Page, email: string, password: string) {
  await page.getByLabel("邮箱").fill(email)
  await page.getByLabel("密码", { exact: true }).fill(password)
  await page.getByRole("button", { name: "登录" }).click()
}

export async function logInUser(page: Page, email: string, password: string) {
  await page.goto("/login")
  await submitLogin(page, email, password)
  await expect(page).toHaveURL("/")
  await expect(page.getByText("账号", { exact: true })).toBeVisible()
}

export async function logOutUser(page: Page) {
  const openDialog = page.getByRole("dialog").first()

  if (await openDialog.isVisible().catch(() => false)) {
    await page.keyboard.press("Escape")
    await expect(openDialog).not.toBeVisible()
  }

  await page.getByTestId("user-menu").click()
  await page.getByRole("menuitem", { name: "退出登录" }).click()
  await expect(page).toHaveURL("/login")
}
