import { expect, type Page, test } from "@playwright/test"

import { card, line, seed, settled, signIn } from "./helpers"

function cardRows(page: Page, name: string | RegExp) {
  return page
    .getByRole("main")
    .getByRole("region", { name })
    .getByRole("listitem")
}

async function openMenu(page: Page, cardName: string, row: number) {
  await cardRows(page, cardName)
    .nth(row)
    .getByRole("button", { name: "Line menu" })
    .click()
  return page.getByRole("menu")
}

test("mark delegated", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes")],
  })
  await page.goto("/")
  const menu = await openMenu(page, "Next", 0)
  await menu.getByRole("menuitem", { name: "Mark delegated" }).click()
  await expect(menu).toHaveCount(0)
  const dot = cardRows(page, "Next").nth(0).getByRole("button").first()
  await expect(dot).toHaveAccessibleName("Delegated to someone else")
  await settled(page)
  await page.reload()
  await expect(dot).toHaveAccessibleName("Delegated to someone else")
})

test("move to someday", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next"), card("someday")],
    lines: [line("next", 0, "Taxes"), line("someday", 0, "Learn Welsh")],
  })
  await page.goto("/")
  const items = (await openMenu(page, "Next", 0)).getByRole("menuitem")
  await expect(items).toHaveText([
    "Mark delegated",
    "Move to Today",
    "Move to Someday",
    "Delete",
  ])
  await items.filter({ hasText: "Move to Someday" }).click()
  await expect(cardRows(page, "Next").nth(0)).not.toContainText("Taxes")
  await expect(cardRows(page, "Someday").nth(1)).toContainText("Taxes")
})

test("move to a full card is disabled", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next"), card("someday")],
    lines: [
      line("next", 0, "Taxes"),
      ...Array.from({ length: 10 }, (_, i) =>
        line("someday", i, `Idea ${i + 1}`)
      ),
    ],
  })
  await page.goto("/")
  const menu = await openMenu(page, "Next", 0)
  await expect(
    menu.getByRole("menuitem", { name: "Move to Someday" })
  ).toBeDisabled()
  await expect(
    menu.getByRole("menuitem", { name: "Move to Today" })
  ).toBeEnabled()
})

test("delete", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes")],
  })
  await page.goto("/")
  const menu = await openMenu(page, "Next", 0)
  await menu.getByRole("menuitem", { name: "Delete" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(cardRows(page, "Next").nth(0)).not.toContainText("Taxes")
  await settled(page)
  await page.reload()
  await expect(cardRows(page, "Next").nth(0)).not.toContainText("Taxes")
})

test("escape and outside clicks close the menu", async ({ context, page }) => {
  const { token } = await signIn(context)
  await seed(token, {
    cards: [card("next")],
    lines: [line("next", 0, "Taxes")],
  })
  await page.goto("/")
  let menu = await openMenu(page, "Next", 0)
  await expect(menu).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toHaveCount(0)
  menu = await openMenu(page, "Next", 0)
  await expect(menu).toBeVisible()
  await page.getByRole("heading", { name: "Someday" }).click()
  await expect(menu).toHaveCount(0)
})

test("empty rows have no menu", async ({ context, page }) => {
  await signIn(context)
  await page.goto("/")
  await expect(
    cardRows(page, "Next").nth(0).getByRole("button", { name: "Line menu" })
  ).toHaveCount(0)
})
