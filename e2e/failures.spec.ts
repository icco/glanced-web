import { expect, type Page, test } from "@playwright/test"

import { card, failNext, line, MOCK_URL, seed, signIn } from "./helpers"

function cardRows(page: Page, name: string | RegExp) {
  return page
    .getByRole("main")
    .getByRole("region", { name })
    .getByRole("listitem")
}

async function typeInNext(page: Page, text: string) {
  const rows = cardRows(page, "Next")
  await rows.nth(0).click()
  await page.keyboard.type(text)
  return rows.nth(0).getByRole("textbox")
}

// A full reload clears this marker, so it proves the page stayed put.
async function markPage(page: Page) {
  await page.evaluate(() => {
    ;(window as unknown as { stayed: boolean }).stayed = true
  })
}

async function pageStayed(page: Page) {
  await page.waitForTimeout(1000)
  expect(
    await page.evaluate(
      () => (window as unknown as { stayed?: boolean }).stayed
    )
  ).toBe(true)
}

test("save that fails in transit keeps text", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/")
  const input = await typeInNext(page, "Dentist")
  await page.route("**/*", (route) =>
    route.request().method() === "POST" &&
    route.request().headers()["next-action"]
      ? route.abort()
      : route.continue()
  )
  await page.keyboard.press("Enter")
  await expect(page.getByText("Couldn't save. Try again.")).toBeVisible()
  await expect(input).toHaveValue("Dentist")
  await expect(page.getByRole("region", { name: "Next" })).toBeVisible()
})

test("action that gets a 401 goes to login", async ({ context, page }) => {
  const { token } = await signIn(context)
  await page.goto("/")
  await typeInNext(page, "Dentist")
  await failNext(token, "POST", "/v1/cards/next/lines", 401)
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/login$/)
})

test("focus while offline keeps the draft", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/")
  const input = await typeInNext(page, "Dentist")
  await markPage(page)
  await context.setOffline(true)
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await pageStayed(page)
  await expect(input).toHaveValue("Dentist")
  await context.setOffline(false)
})

test("focus with the server unreachable keeps the draft", async ({
  context,
  page,
}) => {
  await signIn(context)
  await page.goto("/")
  const input = await typeInNext(page, "Dentist")
  await markPage(page)
  await page.route("**/*", (route) =>
    route.request().headers()["rsc"] ? route.abort() : route.continue()
  )
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await pageStayed(page)
  await expect(input).toHaveValue("Dentist")
})

test("coming back online refreshes", async ({ context, page }) => {
  const { token } = await signIn(context)
  const taxes = line("next", 0, "Taxes")
  await seed(token, { cards: [card("next")], lines: [taxes] })
  await page.goto("/")
  const next = page.getByRole("main").getByRole("region", { name: "Next" })
  await expect(next).toContainText("Taxes")
  await context.setOffline(true)
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await seed(token, {
    cards: [card("next")],
    lines: [taxes, line("next", 1, "Dentist")],
  })
  await context.setOffline(false)
  await expect(next).toContainText("Dentist")
})

test("line deleted elsewhere says so and keeps the draft", async ({
  context,
  page,
}) => {
  const { token } = await signIn(context)
  const taxes = line("next", 0, "Taxes")
  await seed(token, { cards: [card("next")], lines: [taxes] })
  await page.goto("/")
  const rows = cardRows(page, "Next")
  await expect(rows.nth(0)).toContainText("Taxes")
  const res = await fetch(`${MOCK_URL}/v1/lines/${taxes.id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(res.status).toBe(204)
  await rows.nth(0).getByRole("button", { name: "Taxes" }).click()
  await page.keyboard.type(" due")
  await page.keyboard.press("Enter")
  await expect(
    page.getByText("That line changed on another device.")
  ).toBeVisible()
  await expect(rows.nth(0).getByRole("button", { name: "To do" })).toHaveCount(
    0
  )
  await expect(rows.nth(0).getByRole("textbox")).toHaveValue("Taxes due")
  await page.keyboard.press("Enter")
  await expect(rows.nth(0).getByRole("textbox")).toHaveCount(0)
  await expect(rows.nth(0)).toContainText("Taxes due")
})
