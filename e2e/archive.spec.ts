import { expect, test } from "@playwright/test"

import { card, line, seed, settled, signIn } from "./helpers"

function daysBefore(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - n)
  return d.toISOString().slice(0, 10)
}

function label(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
}

test("lists past cards newest first", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const [d1, d2, d3] = [1, 2, 3].map((n) => daysBefore(today, n))
  await seed(token, {
    cards: [
      card(`today:${d3}`, 2),
      card(`today:${d1}`),
      card(`today:${d2}`),
      card(`today:${today}`),
    ],
    lines: [
      line(`today:${d1}`, 0, "Ship the PR", "done"),
      line(`today:${d1}`, 1, "Review design doc"),
      line(`today:${d3}`, 0, "Email Ada", "done"),
      line(`today:${d3}`, 1, "Call Bob", "done"),
      line(`today:${d3}`, 2, "Taxes", "half"),
      line(`today:${today}`, 0, "Not archived yet"),
    ],
  })
  await page.goto("/archive")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Archive")
  const rows = page.getByRole("main").getByRole("listitem")
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(0)).toContainText(label(d1))
  await expect(rows.nth(0)).toContainText("1/2 done")
  await expect(rows.nth(1)).toContainText(label(d2))
  await expect(rows.nth(1)).toContainText("0/0 done")
  await expect(rows.nth(2)).toContainText(label(d3))
  await expect(rows.nth(2)).toContainText("2/3 done")
  await expect(rows.nth(2).getByLabel("Rated 2 of 3")).toBeVisible()
  await rows.nth(0).getByRole("link").click()
  await expect(page).toHaveURL(new RegExp(`/cards/today(:|%3A)${d1}$`))
})

test("opens and edits a past card", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const id = `today:${daysBefore(today, 1)}`
  await seed(token, { cards: [card(id)], lines: [line(id, 0, "Ship the PR")] })
  await page.goto(`/cards/${id}`)
  const panel = page.getByRole("main").getByRole("region")
  await expect(panel).toHaveCount(1)
  await expect(panel).toHaveAccessibleName(
    new RegExp(`^${label(daysBefore(today, 1))}`)
  )
  await panel.getByRole("button", { name: "To do" }).click()
  await expect(panel.getByRole("button", { name: "In progress" })).toBeVisible()
  await settled(page)
  await page.reload()
  await expect(
    page
      .getByRole("main")
      .getByRole("region")
      .getByRole("button", { name: "In progress" })
  ).toBeVisible()
  await page.getByRole("main").getByRole("listitem").first().focus()
  await page.keyboard.press("Space")
  await expect(
    page
      .getByRole("main")
      .getByRole("region")
      .getByRole("button", { name: "Done" })
  ).toBeVisible()
})

test("move from a past card to today", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const id = `today:${daysBefore(today, 2)}`
  await seed(token, { cards: [card(id)], lines: [line(id, 0, "Old task")] })
  await page.goto(`/cards/${id}`)
  const rows = page.getByRole("main").getByRole("region").getByRole("listitem")
  await rows.nth(0).getByRole("button", { name: "Line menu" }).click()
  await page.getByRole("menuitem", { name: "Move to Today" }).click()
  await expect(rows.nth(0)).not.toContainText("Old task")
  await page.goto("/")
  await expect(
    page
      .getByRole("main")
      .getByRole("region", { name: /^Today/ })
      .getByRole("listitem")
      .nth(0)
  ).toContainText("Old task")
})

test("empty archive", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/archive")
  await expect(
    page.getByRole("main").getByText("Past Today cards show up here.")
  ).toBeVisible()
})

test("next is not an archive card", async ({ context, page }) => {
  await signIn(context)
  // The template's root loading.tsx streams the shell first, so the status
  // stays 200 and the not-found page renders with a noindex tag.
  for (const path of ["/cards/next", "/cards/today:2026-13-45"]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Page not found"
    )
    await expect(
      page.locator('meta[name="robots"][content*="noindex"]').first()
    ).toBeAttached()
  }
})

test("load more pages through the archive", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const dates = Array.from({ length: 61 }, (_, i) => daysBefore(today, i + 1))
  await seed(token, { cards: dates.map((d) => card(`today:${d}`)) })
  await page.goto("/archive")
  const rows = page.getByRole("main").getByRole("listitem")
  await expect(rows).toHaveCount(60)
  await page.getByRole("link", { name: "Load more" }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.nth(0)).toContainText(label(dates[60]))
  await expect(page.getByRole("link", { name: "Load more" })).toHaveCount(0)
})

test("archive refreshes on focus", async ({ context, page }) => {
  const { token, today } = await signIn(context)
  const [d1, d2] = [1, 2].map((n) => daysBefore(today, n))
  await seed(token, { cards: [card(`today:${d1}`)] })
  await page.goto("/archive")
  const rows = page.getByRole("main").getByRole("listitem")
  await expect(rows).toHaveCount(1)
  await seed(token, { cards: [card(`today:${d1}`), card(`today:${d2}`)] })
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await expect(rows).toHaveCount(2)
})
