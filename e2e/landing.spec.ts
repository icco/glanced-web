import { expect, test } from "@playwright/test"

test("logged out home explains Glanced", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Glanced")
  const main = page.getByRole("main")
  await expect(main.getByRole("link", { name: "Sign up" })).toHaveAttribute(
    "href",
    "/signup"
  )
  await expect(main.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/login"
  )
  await expect(
    main.getByRole("link", { name: "Get the Android app" })
  ).toHaveAttribute("href", "https://github.com/icco/glanced/releases/latest")
})

test("privacy and terms render", async ({ page }) => {
  for (const [path, title] of [
    ["/privacy", "Privacy Policy"],
    ["/terms", "Terms of Service"],
  ]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
  }
  for (const path of ["/", "/privacy", "/terms"]) {
    await page.goto(path)
    const legal = page.getByRole("navigation", { name: "Legal" })
    await expect(legal.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "/privacy"
    )
    await expect(legal.getByRole("link", { name: "Terms" })).toHaveAttribute(
      "href",
      "/terms"
    )
    const nav = await legal.boundingBox()
    const footer = await page.getByRole("contentinfo").boundingBox()
    expect(nav?.y ?? Infinity).toBeLessThan(footer?.y ?? -Infinity)
  }
})
