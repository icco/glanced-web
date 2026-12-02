"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { SAVE_FAILED } from "@/lib/action"
import { api, ApiError, CardFullError, UnauthorizedError } from "@/lib/api"
import type { Signal } from "@/lib/model"
import { requireToken } from "@/lib/session"

export type ActionResult = { ok: true } | { ok: false; error: string }

async function run(
  call: (token: string) => Promise<unknown>
): Promise<ActionResult> {
  const token = await requireToken()
  let failure: unknown = null
  try {
    await call(token)
  } catch (err) {
    failure = err
  }
  if (failure instanceof UnauthorizedError) {
    redirect("/login")
  }
  if (failure instanceof CardFullError) {
    return { ok: false, error: "That card is full." }
  }
  if (failure instanceof ApiError && failure.status === 404) {
    refresh()
    return { ok: false, error: "That line changed on another device." }
  }
  if (failure !== null) {
    console.error(failure)
    return { ok: false, error: SAVE_FAILED }
  }
  refresh()
  return { ok: true }
}

export async function saveLineAction(
  cardId: string,
  position: number,
  lineId: string | null,
  text: string
): Promise<ActionResult> {
  const trimmed = text.trim()
  if (lineId === null) {
    if (trimmed === "") {
      return { ok: true }
    }
    return run((t) => api().addLine(t, cardId, trimmed, position))
  }
  if (trimmed === "") {
    return run((t) => api().deleteLine(t, lineId))
  }
  return run((t) => api().updateLine(t, lineId, { text: trimmed }))
}

export async function setSignalAction(
  lineId: string,
  signal: Signal
): Promise<ActionResult> {
  return run((t) => api().updateLine(t, lineId, { signal }))
}

export async function rateAction(
  cardId: string,
  n: number
): Promise<ActionResult> {
  return run((t) => api().setCardSignal(t, cardId, n))
}

export async function moveAction(
  lineId: string,
  cardId: string
): Promise<ActionResult> {
  return run((t) => api().moveLine(t, lineId, cardId))
}

export async function deleteAction(lineId: string): Promise<ActionResult> {
  return run((t) => api().deleteLine(t, lineId))
}

export async function carryOverAction(
  fromCardId: string,
  toDate: string,
  lineIds: string[]
): Promise<ActionResult> {
  return run((t) => api().carryOver(t, fromCardId, toDate, lineIds))
}
