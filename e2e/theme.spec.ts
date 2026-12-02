import { expect, test } from "@playwright/test"

import { card, line, seed, signIn } from "./helpers"

for (const scheme of ["light", "dark"] as const) {
  test(`signal glyphs are readable in ${scheme}`, async ({ context, page }) => {
    const { token } = await signIn(context)
    await seed(token, {
      cards: [card("next")],
      lines: [
        line("next", 0, "Ship the PR"),
        line("next", 1, "Review design doc", "half"),
        line("next", 2, "Email Ada", "done"),
        line("next", 3, "Call Bob", "delegated"),
      ],
    })
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("data-theme", scheme)
    const ratios = await page.evaluate(() => {
      const ctx = document.createElement("canvas").getContext("2d")!
      const over = (bg: string, fg?: string) => {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, 1, 1)
        if (fg) {
          ctx.fillStyle = fg
          ctx.fillRect(0, 0, 1, 1)
        }
        return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3))
      }
      const lum = (c: number[]) => {
        const [r, g, b] = c.map((v) => {
          const s = v / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const panel = document.querySelector('[data-card-id="next"]')!
      const bg = getComputedStyle(panel).backgroundColor
      const back = over(bg)
      const out: Record<string, number> = {}
      for (const name of [
        "To do",
        "In progress",
        "Done",
        "Delegated to someone else",
      ]) {
        const glyph = panel.querySelector(`[aria-label="${name}"]`)!
        const front = over(bg, getComputedStyle(glyph).color)
        const [hi, lo] = [lum(front), lum(back)].sort((a, b) => b - a)
        out[name] = (hi + 0.05) / (lo + 0.05)
      }
      return out
    })
    for (const [name, ratio] of Object.entries(ratios)) {
      expect(ratio, name).toBeGreaterThanOrEqual(3)
    }
  })
}
