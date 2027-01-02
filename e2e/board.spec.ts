import { expect, type Page, test } from "@playwright/test"

import { card, failNext, line, seed, signIn } from "./helpers"

function regions(page: Page) {
  return page.getByRole("main").getByRole("region")
}

test("shows three cards", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const t = `today:${today}`
  await seed(token, {
    cards: [card(t, 2), card("next")],
    lines: [
      line(t, 0, "Ship the PR"),
      line(t, 1, "Review design doc", "half"),
      line("next", 0, "Taxes"),
    ],
  })
  await page.goto("/")

  const r = regions(page)
  await expect(r).toHaveCount(3)
  await expect(r.nth(0)).toHaveAccessibleName(/^Today/)
  await expect(r.nth(1)).toHaveAccessibleName("Next")
  await expect(r.nth(2)).toHaveAccessibleName("Someday")

  const heading = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
  await expect(r.nth(0).getByRole("heading")).toContainText(heading)

  for (let i = 0; i < 3; i++) {
    const rows = r.nth(i).getByRole("listitem")
    await expect(rows).toHaveCount(10)
    await expect(rows.first()).toContainText("1")
    await expect(rows.last()).toContainText("10")
  }

  const todayRows = r.nth(0).getByRole("listitem")
  await expect(todayRows.nth(0)).toContainText("Ship the PR")
  await expect(
    todayRows.nth(0).getByRole("button", { name: "To do" })
  ).toBeVisible()
  await expect(todayRows.nth(1)).toContainText("Review design doc")
  await expect(
    todayRows.nth(1).getByRole("button", { name: "In progress" })
  ).toBeVisible()
  await expect(r.nth(1).getByRole("listitem").nth(0)).toContainText("Taxes")

  await expect(
    r.nth(0).getByRole("button", { name: "Rate the day 2" })
  ).toHaveAttribute("aria-pressed", "true")
  await expect(
    r.nth(0).getByRole("button", { name: "Rate the day 3" })
  ).toHaveAttribute("aria-pressed", "false")
})

test("shows overflow lines", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes"), line("next", 11, "Overflow item")],
  })
  await page.goto("/")

  const rows = regions(page).nth(1).getByRole("listitem")
  await expect(rows).toHaveCount(11)
  await expect(rows.nth(9)).not.toContainText("Overflow item")
  await expect(rows.nth(10)).toContainText("Overflow item")
})

test("strikes through done lines", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes"), line("next", 1, "Call Ada", "done")],
  })
  await page.goto("/")

  const rows = regions(page).nth(1).getByRole("listitem")
  await expect(rows.nth(1).getByRole("button", { name: "Call Ada" })).toHaveCSS(
    "text-decoration-line",
    "line-through"
  )
  await expect(rows.nth(0).getByRole("button", { name: "Taxes" })).toHaveCSS(
    "text-decoration-line",
    "none"
  )
})

test("refreshes on focus", async ({ context, page }) => {
  const { token } = await signIn(context)
  const taxes = line("next", 0, "Taxes")
  await seed(token, { cards: [card("next")], lines: [taxes] })
  await page.goto("/")
  const next = regions(page).nth(1)
  await expect(next).toContainText("Taxes")

  await seed(token, {
    cards: [card("next")],
    lines: [taxes, line("next", 1, "Dentist")],
  })
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await expect(next).toContainText("Dentist")
})

test("expired session goes to login", async ({ context, page }) => {
  const { token } = await signIn(context)
  await failNext(token, "GET", "/v1/board", 401)
  await page.goto("/")
  await expect(page).toHaveURL(/\/login$/)
})

test("cards stack when narrow", async ({ context, page }) => {
  await signIn(context)
  await page.setViewportSize({ width: 600, height: 900 })
  await page.goto("/")

  const r = regions(page)
  await expect(r).toHaveCount(3)
  const xs = await Promise.all(
    [0, 1, 2].map(async (i) => (await r.nth(i).boundingBox())?.x)
  )
  expect(new Set(xs).size).toBe(1)
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth
  )
  expect(scrollWidth).toBeLessThanOrEqual(600)
})
