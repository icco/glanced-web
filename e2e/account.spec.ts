import { type BrowserContext, expect, type Page, test } from "@playwright/test"

import { failNext, MOCK_URL, signIn } from "./helpers"

const PASSWORD = "correct horse battery staple"

async function hasSession(context: BrowserContext): Promise<boolean> {
  return (await context.cookies()).some((c) => c.name === "glanced_session")
}

function section(page: Page, name: string) {
  return page.getByRole("main").getByRole("region", { name })
}

test("account page keeps the site header and footer", async ({
  context,
  page,
}) => {
  await signIn(context)
  await page.goto("/account")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your account"
  )
  await expect(page.getByRole("main")).toContainText("ada@example.com")
  const header = page.getByRole("banner")
  for (const name of ["Today", "Archive", "Account"]) {
    await expect(header.getByRole("link", { name, exact: true })).toBeVisible()
  }
  await expect(page.getByRole("contentinfo")).toContainText("Nat Welch")
})

test("the header link opens the account page", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/")
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Account", exact: true })
    .click()
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your account"
  )
})

test("signed out visitors go to sign in", async ({ page }) => {
  await page.goto("/account")
  await expect(page).toHaveURL(/\/login$/)
})

test("expired session goes to sign in", async ({ context, page }) => {
  const { token } = await signIn(context)
  await failNext(token, "GET", "/v1/account", 401)
  await page.goto("/account")
  await expect(page).toHaveURL(/\/login$/)
})

test("signs another device out", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/account")
  const rows = section(page, "Devices").locator("tbody tr")
  await expect(rows).toHaveCount(2)
  await expect(rows.filter({ hasText: "Firefox" })).toContainText(
    "This browser"
  )
  await expect(rows.filter({ hasText: "Glanced Android" })).toContainText(
    "Nov 12, 2026"
  )
  await rows
    .filter({ hasText: "Glanced Android" })
    .getByRole("button", { name: "Sign out Glanced Android" })
    .click()
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "Device signed out."
  )
  await expect(rows).toHaveCount(1)
})

test("changes the password", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/account")
  const form = section(page, "Change password")
  await form.getByLabel("Current password").fill("not the password")
  await form.getByLabel("New password").fill("a much longer passphrase")
  await form.getByRole("button", { name: "Change password" }).click()
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Current password is wrong."
  )
  await form.getByLabel("Current password").fill(PASSWORD)
  await form.getByLabel("New password").fill("a much longer passphrase")
  await form.getByRole("button", { name: "Change password" }).click()
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "Password changed."
  )
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0)
})

test("a failed save says so", async ({ context, page }) => {
  const { token } = await signIn(context)
  await page.goto("/account")
  await failNext(token, "POST", "/v1/account/password", 500)
  const form = section(page, "Change password")
  await form.getByLabel("Current password").fill(PASSWORD)
  await form.getByLabel("New password").fill("a much longer passphrase")
  await form.getByRole("button", { name: "Change password" }).click()
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Couldn't save. Try again."
  )
})

test("deleting the account needs the password", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/account")
  const form = section(page, "Delete account")
  await form.getByLabel("Password").fill("not the password")
  await form.getByRole("button", { name: "Delete account" }).click()
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Password is wrong; account not deleted."
  )
  expect(await hasSession(context)).toBe(true)
  await form.getByLabel("Password").fill(PASSWORD)
  await form.getByRole("button", { name: "Delete account" }).click()
  await expect(page).toHaveURL(/\/signup$/)
  expect(await hasSession(context)).toBe(false)
})

test("sign out ends the session", async ({ context, page }) => {
  const { token } = await signIn(context)
  await page.goto("/account")
  await page
    .getByRole("main")
    .getByRole("button", { name: "Sign out", exact: true })
    .click()
  await expect(page).toHaveURL(/\/login$/)
  expect(await hasSession(context)).toBe(false)
  const res = await fetch(`${MOCK_URL}/v1/account`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(res.status).toBe(401)
})
