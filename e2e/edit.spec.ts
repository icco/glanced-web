import { expect, type Page, test } from "@playwright/test"

import { card, failNext, line, seed, settled, signIn } from "./helpers"

function cardRows(page: Page, name: string | RegExp) {
  return page
    .getByRole("main")
    .getByRole("region", { name })
    .getByRole("listitem")
}

test("add a line", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/")
  const rows = cardRows(page, "Next")
  await rows.nth(0).click()
  await page.keyboard.type("Taxes")
  await page.keyboard.press("Enter")
  await expect(rows.nth(0).getByRole("textbox")).toHaveCount(0)
  await expect(rows.nth(0)).toContainText("Taxes")
})

test("edit text", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes")],
  })
  await page.goto("/")
  const rows = cardRows(page, "Next")
  await rows.nth(0).getByText("Taxes").click()
  const input = rows.nth(0).getByRole("textbox")
  await expect(input).toHaveValue("Taxes")
  await input.fill("File taxes")
  await input.press("Enter")
  await expect(input).toHaveCount(0)
  await expect(rows.nth(0)).toContainText("File taxes")
})

test("escape cancels an edit", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes")],
  })
  await page.goto("/")
  const rows = cardRows(page, "Next")
  await rows.nth(0).getByText("Taxes").click()
  const input = rows.nth(0).getByRole("textbox")
  await input.fill("Something else")
  await input.press("Escape")
  await expect(input).toHaveCount(0)
  await expect(rows.nth(0)).toContainText("Taxes")
  await settled(page)
  await page.reload()
  await expect(cardRows(page, "Next").nth(0)).toContainText("Taxes")
})

test("clear text deletes", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes")],
  })
  await page.goto("/")
  const rows = cardRows(page, "Next")
  await rows.nth(0).getByText("Taxes").click()
  const input = rows.nth(0).getByRole("textbox")
  await input.fill("")
  await input.press("Enter")
  await expect(input).toHaveCount(0)
  await expect(rows.nth(0)).not.toContainText("Taxes")
  await settled(page)
  await page.reload()
  await expect(cardRows(page, "Next").nth(0)).not.toContainText("Taxes")
})

test("cycle signal", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const t = `today:${today}`
  await seed(token, { cards: [card(t)], lines: [line(t, 0, "Ship the PR")] })
  await page.goto("/")
  const dot = cardRows(page, /^Today/)
    .nth(0)
    .getByRole("button")
    .first()
  await expect(dot).toHaveAccessibleName("To do")
  await dot.click()
  await expect(dot).toHaveAccessibleName("In progress")
  await dot.click()
  await expect(dot).toHaveAccessibleName("Done")
  await dot.click()
  await expect(dot).toHaveAccessibleName("To do")
  await settled(page)
  await page.reload()
  await expect(
    cardRows(page, /^Today/)
      .nth(0)
      .getByRole("button")
      .first()
  ).toHaveAccessibleName("To do")
})

test("signal survives a reload", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const t = `today:${today}`
  await seed(token, { cards: [card(t)], lines: [line(t, 0, "Ship the PR")] })
  await page.goto("/")
  await cardRows(page, /^Today/)
    .nth(0)
    .getByRole("button", { name: "To do" })
    .click()
  await expect(
    cardRows(page, /^Today/)
      .nth(0)
      .getByRole("button", { name: "In progress" })
  ).toBeVisible()
  await settled(page)
  await page.reload()
  await expect(
    cardRows(page, /^Today/)
      .nth(0)
      .getByRole("button", { name: "In progress" })
  ).toBeVisible()
})

test("delegated does not cycle", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Ask Bob", "delegated")],
  })
  await page.goto("/")
  const dot = cardRows(page, "Next").nth(0).getByRole("button").first()
  await expect(dot).toHaveAccessibleName("Delegated to someone else")
  await dot.click()
  await settled(page)
  await page.reload()
  await expect(
    cardRows(page, "Next").nth(0).getByRole("button").first()
  ).toHaveAccessibleName("Delegated to someone else")
})

test("rate the day", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/")
  const today = page.getByRole("main").getByRole("region", { name: /^Today/ })
  const three = today.getByRole("button", { name: "Rate the day 3" })
  const two = today.getByRole("button", { name: "Rate the day 2" })
  await three.click()
  await expect(three).toHaveAttribute("aria-pressed", "true")
  await three.click()
  await expect(two).toHaveAttribute("aria-pressed", "true")
  await expect(three).toHaveAttribute("aria-pressed", "false")
  await settled(page)
  await page.reload()
  await expect(two).toHaveAttribute("aria-pressed", "true")
})

test("failed save keeps text", async ({ context, page }) => {
  const { token } = await signIn(context)
  await failNext(token, "POST", "/v1/cards/next/lines", 500)
  await page.goto("/")
  const rows = cardRows(page, "Next")
  await rows.nth(0).click()
  await page.keyboard.type("Dentist")
  await page.keyboard.press("Enter")
  await expect(page.getByText("Couldn't save. Try again.")).toBeVisible()
  await expect(rows.nth(0).getByRole("textbox")).toHaveValue("Dentist")
})

test("full card says so", async ({ context, page }) => {
  const { token } = await signIn(context)
  await failNext(token, "POST", "/v1/cards/next/lines", 409)
  await page.goto("/")
  await cardRows(page, "Next").nth(0).click()
  await page.keyboard.type("Dentist")
  await page.keyboard.press("Enter")
  await expect(page.getByText("That card is full.")).toBeVisible()
})
