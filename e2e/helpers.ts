import { randomUUID } from "node:crypto"

import { type BrowserContext, expect, type Page } from "@playwright/test"

import type { Card, Line, Signal } from "@/lib/model"
import { localDate } from "@/lib/today"

export const WEB_URL = "http://localhost:18080"
export const MOCK_URL = `http://127.0.0.1:${process.env.MOCK_API_PORT ?? 18081}`

export async function signIn(
  context: BrowserContext
): Promise<{ token: string; today: string }> {
  const token = randomUUID()
  await context.addCookies([
    { name: "glanced_session", value: token, url: WEB_URL },
    { name: "glanced_tz", value: "UTC", url: WEB_URL },
  ])
  return { token, today: localDate(new Date(), "UTC") }
}

async function post(token: string, path: string, body: unknown) {
  const res = await fetch(`${MOCK_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new Error(`mock ${path} returned ${res.status}`)
  }
}

export async function seed(
  token: string,
  data: { cards?: Card[]; lines?: Line[] }
): Promise<void> {
  await post(token, "/__seed", {
    cards: data.cards ?? [],
    lines: data.lines ?? [],
  })
}

export async function failNext(
  token: string,
  method: string,
  path: string,
  status: number
): Promise<void> {
  await post(token, "/__fail", { method, path, status })
}

export function card(id: string, card_signal = 0): Card {
  const date = id.startsWith("today:") ? id.slice("today:".length) : null
  return {
    id,
    kind: date ? "today" : (id as Card["kind"]),
    date,
    card_signal,
    updated_at: 1,
    device_id: "phone",
    deleted: false,
  }
}

export function line(
  cardId: string,
  position: number,
  text: string,
  signal: Signal = "empty"
): Line {
  return {
    id: randomUUID(),
    card_id: cardId,
    position,
    text,
    signal,
    migrated_to: null,
    updated_at: 1,
    device_id: "phone",
    deleted: false,
  }
}

// Optimistic updates show before the save lands; wait for every row and
// rating to finish saving before a reload.
export async function settled(page: Page): Promise<void> {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
}

// Keyboard marks the first row tabbable once it has mounted its listeners.
export async function hydrated(page: Page): Promise<void> {
  await expect(page.locator('[data-line-row][tabindex="0"]')).toHaveCount(1)
}
