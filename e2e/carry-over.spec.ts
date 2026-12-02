import { expect, type Page, test } from "@playwright/test"

import { card, line, seed, signIn } from "./helpers"

function dayBefore(date: string): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

async function seedYesterday(
  page: Page,
  context: Parameters<typeof signIn>[0]
) {
  const { token, today } = await signIn(context)
  const y = `today:${dayBefore(today)}`
  await seed(token, {
    cards: [card(y)],
    lines: [
      line(y, 0, "Ship the PR"),
      line(y, 1, "Review design doc", "half"),
      line(y, 2, "Email Ada", "done"),
    ],
  })
  await page.goto("/")
  return page.getByRole("dialog", { name: "Carry over from yesterday?" })
}

test("offers unfinished lines", async ({ context, page }) => {
  const dialog = await seedYesterday(page, context)
  await expect(dialog).toBeVisible()
  const boxes = dialog.getByRole("checkbox")
  await expect(boxes).toHaveCount(2)
  await expect(
    dialog.getByRole("checkbox", { name: "Ship the PR" })
  ).toBeChecked()
  await expect(
    dialog.getByRole("checkbox", { name: "Review design doc" })
  ).toBeChecked()
  await expect(dialog).not.toContainText("Email Ada")
})

test("carries the checked lines", async ({ context, page }) => {
  const dialog = await seedYesterday(page, context)
  await dialog.getByRole("checkbox", { name: "Review design doc" }).uncheck()
  await dialog.getByRole("button", { name: "Carry over" }).click()
  await expect(dialog).toBeHidden()
  const rows = page
    .getByRole("main")
    .getByRole("region", { name: /^Today/ })
    .getByRole("listitem")
  await expect(rows.nth(0)).toContainText("Ship the PR")
  await expect(rows.nth(1)).not.toContainText("Review design doc")
})

test("not now hides it for today", async ({ context, page }) => {
  const dialog = await seedYesterday(page, context)
  await expect(dialog).toBeVisible()
  await dialog.getByRole("button", { name: "Not now" }).click()
  await expect(dialog).toBeHidden()
  await page.reload()
  // A working rating click proves the page hydrated, so the dialog had its chance to open.
  const one = page
    .getByRole("main")
    .getByRole("button", { name: "Rate the day 1" })
  await one.click()
  await expect(one).toHaveAttribute("aria-pressed", "true")
  await expect(dialog).toBeHidden()
})
