"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { HelpDialog } from "@/components/HelpDialog"

const ROW = "[data-line-row]"
const CARD = "[data-card-panel]"

const moves: Record<string, [number, number]> = {
  j: [0, 1],
  ArrowDown: [0, 1],
  k: [0, -1],
  ArrowUp: [0, -1],
  h: [-1, 0],
  ArrowLeft: [-1, 0],
  l: [1, 0],
  ArrowRight: [1, 0],
}

function grid(): HTMLElement[][] {
  return [...document.querySelectorAll<HTMLElement>(CARD)].map((c) => [
    ...c.querySelectorAll<HTMLElement>(ROW),
  ])
}

function locate(cards: HTMLElement[][], row: Element | null) {
  for (let c = 0; c < cards.length; c++) {
    const r = cards[c].findIndex((el) => el === row)
    if (r >= 0) {
      return { c, r }
    }
  }
  return null
}

function typing(el: Element | null): boolean {
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable ||
      el.matches("input, textarea, select") ||
      el.closest("dialog[open], [role=menu]") !== null)
  )
}

function focusRow(row: HTMLElement | undefined) {
  if (!row) {
    return
  }
  document
    .querySelectorAll<HTMLElement>(`${ROW}[tabindex="0"]`)
    .forEach((el) => el.setAttribute("tabindex", "-1"))
  row.setAttribute("tabindex", "0")
  row.focus()
}

// Rows keep tabIndex -1 in React; this moves the single tabindex="0" to the
// row the user last focused so Tab returns to it.
export function Keyboard() {
  const router = useRouter()
  const [help, setHelp] = useState(false)
  const last = useRef({ c: 0, r: 0 })

  useEffect(() => {
    if (!document.querySelector(`${ROW}[tabindex="0"]`)) {
      document.querySelector(ROW)?.setAttribute("tabindex", "0")
    }

    const onFocus = (e: FocusEvent) => {
      const row = e.target instanceof Element ? e.target.closest(ROW) : null
      const at = locate(grid(), row)
      if (at) {
        last.current = at
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        typing(document.activeElement)
      ) {
        return
      }
      if (e.key === "?") {
        e.preventDefault()
        setHelp(true)
        return
      }
      if (e.key === "t" || e.key === "a") {
        e.preventDefault()
        router.push(e.key === "t" ? "/" : "/archive")
        return
      }
      const move = moves[e.key]
      if (!move) {
        return
      }
      const cards = grid()
      const current = locate(
        cards,
        document.activeElement?.closest(ROW) ?? null
      )
      if (!current && e.key.startsWith("Arrow")) {
        return
      }
      e.preventDefault()
      if (!current) {
        const { c, r } = last.current
        focusRow(cards[c]?.[r] ?? cards[0]?.[0])
        return
      }
      const c = Math.min(Math.max(current.c + move[0], 0), cards.length - 1)
      const r = Math.min(
        Math.max(move[0] === 0 ? current.r + move[1] : current.r, 0),
        cards[c].length - 1
      )
      focusRow(cards[c][r])
    }

    document.addEventListener("focusin", onFocus)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("focusin", onFocus)
      document.removeEventListener("keydown", onKey)
    }
  }, [router])

  return <HelpDialog open={help} onClose={() => setHelp(false)} />
}
