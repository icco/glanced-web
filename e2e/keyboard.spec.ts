import { expect, type Page, test } from "@playwright/test"

import { card, hydrated, line, seed, settled, signIn } from "./helpers"

function region(page: Page, name: string | RegExp) {
  return page.getByRole("main").getByRole("region", { name })
}

function rows(page: Page, name: string | RegExp) {
  return region(page, name).getByRole("listitem")
}

async function seedBoard(
  page: Page,
  context: Parameters<typeof signIn>[0]
): Promise<void> {
  const { token, today } = await signIn(context)
  const t = `today:${today}`
  await seed(token, {
    cards: [card(t), card("next")],
    lines: [
      line(t, 0, "Ship the PR"),
      line(t, 1, "Review design doc"),
      line("next", 0, "Taxes"),
    ],
  })
  await page.goto("/")
  await hydrated(page)
}

test("navigate and cycle", async ({ context, page }) => {
  await seedBoard(page, context)
  const today = rows(page, /^Today/)
  await today.nth(0).focus()
  await page.keyboard.press("j")
  await expect(today.nth(1)).toBeFocused()
  await page.keyboard.press("Space")
  await expect(
    today.nth(1).getByRole("button", { name: "In progress" })
  ).toBeVisible()
  await page.keyboard.press("k")
  await expect(today.nth(0)).toBeFocused()
  await page.keyboard.press("k")
  await expect(today.nth(0)).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(today.nth(1)).toBeFocused()
})

test("move across cards", async ({ context, page }) => {
  await seedBoard(page, context)
  await rows(page, /^Today/)
    .nth(2)
    .focus()
  await page.keyboard.press("l")
  await expect(rows(page, "Next").nth(2)).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(rows(page, "Someday").nth(2)).toBeFocused()
  await page.keyboard.press("l")
  await expect(rows(page, "Someday").nth(2)).toBeFocused()
  await page.keyboard.press("h")
  await expect(rows(page, "Next").nth(2)).toBeFocused()
})

test("j starts at the first row", async ({ context, page }) => {
  await seedBoard(page, context)
  await page.keyboard.press("j")
  await expect(rows(page, /^Today/).nth(0)).toBeFocused()
})

test("edit with enter", async ({ context, page }) => {
  await seedBoard(page, context)
  const next = rows(page, "Next")
  await next.nth(0).focus()
  await page.keyboard.press("Enter")
  const input = next.nth(0).getByRole("textbox")
  await expect(input).toHaveValue("Taxes")
  await input.fill("File taxes")
  await input.press("Enter")
  await expect(next.nth(0)).toContainText("File taxes")
})

test("delete with x", async ({ context, page }) => {
  await seedBoard(page, context)
  const next = rows(page, "Next")
  await next.nth(0).focus()
  await page.keyboard.press("x")
  await expect(next.nth(0)).not.toContainText("Taxes")
  await settled(page)
  await page.reload()
  await expect(rows(page, "Next").nth(0)).not.toContainText("Taxes")
})

test("delegate with d and open the menu with m", async ({ context, page }) => {
  await seedBoard(page, context)
  const next = rows(page, "Next")
  await next.nth(0).focus()
  await page.keyboard.press("d")
  await expect(
    next.nth(0).getByRole("button", { name: "Delegated to someone else" })
  ).toBeVisible()
  await next.nth(0).focus()
  await page.keyboard.press("m")
  await expect(
    page.getByRole("menuitem", { name: "Mark delegated" })
  ).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toHaveCount(0)
})

test("rate with number keys", async ({ context, page }) => {
  await seedBoard(page, context)
  const today = region(page, /^Today/)
  await rows(page, /^Today/)
    .nth(0)
    .focus()
  await page.keyboard.press("3")
  await expect(
    today.getByRole("button", { name: "Rate the day 3" })
  ).toHaveAttribute("aria-pressed", "true")
  await rows(page, /^Today/)
    .nth(0)
    .focus()
  await page.keyboard.press("0")
  await expect(
    today.getByRole("button", { name: "Rate the day 3" })
  ).toHaveAttribute("aria-pressed", "false")
})

test("help with question mark", async ({ context, page }) => {
  await seedBoard(page, context)
  await page.keyboard.press("?")
  const help = page.getByRole("dialog", { name: "Help" })
  await expect(help).toBeVisible()
  await expect(help).toContainText("Carried over to a later day")
  await expect(help).toContainText("Mark delegated")
  await page.keyboard.press("Escape")
  await expect(help).toBeHidden()
})

test("shortcuts ignore typing", async ({ context, page }) => {
  await seedBoard(page, context)
  const today = rows(page, /^Today/)
  await today.nth(2).click()
  const input = today.nth(2).getByRole("textbox")
  await expect(input).toBeFocused()
  await page.keyboard.type("jx 2")
  await expect(input).toHaveValue("jx 2")
  await expect(input).toBeFocused()
  await expect(today.nth(0)).toContainText("Ship the PR")
  await expect(
    today.nth(0).getByRole("button", { name: "To do" })
  ).toBeVisible()
  await expect(
    region(page, /^Today/).getByRole("button", { name: "Rate the day 2" })
  ).toHaveAttribute("aria-pressed", "false")
  await page.keyboard.press("Escape")
  await expect(input).toHaveCount(0)
})

test("modifier keys pass through", async ({ context, page }) => {
  await seedBoard(page, context)
  const next = rows(page, "Next")
  await next.nth(0).focus()
  await page.keyboard.press("Control+x")
  await page.keyboard.press("Meta+d")
  await settled(page)
  await page.reload()
  await expect(rows(page, "Next").nth(0)).toContainText("Taxes")
  await expect(
    rows(page, "Next").nth(0).getByRole("button", { name: "To do" })
  ).toBeVisible()
})

test("adding a line keeps focus on its row", async ({ context, page }) => {
  await seedBoard(page, context)
  const today = rows(page, /^Today/)
  await today.nth(2).focus()
  await page.keyboard.press("Enter")
  await page.keyboard.type("Taxes")
  await page.keyboard.press("Enter")
  await expect(today.nth(2)).toContainText("Taxes")
  await expect(today.nth(2)).toBeFocused()
  await page.keyboard.press("j")
  await expect(today.nth(3)).toBeFocused()
  await expect(page.locator('[data-line-row][tabindex="0"]')).toHaveCount(1)
})
