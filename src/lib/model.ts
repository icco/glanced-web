export type Kind = "today" | "next" | "someday"
export type Signal = "empty" | "half" | "done" | "delegated" | "migrated"

export interface Card {
  id: string
  kind: Kind
  date: string | null
  card_signal: number
  updated_at: number
  device_id: string
  deleted: boolean
}

export interface Line {
  id: string
  card_id: string
  position: number
  text: string
  signal: Signal
  migrated_to: string | null
  updated_at: number
  device_id: string
  deleted: boolean
}

export interface CardLines {
  card: Card
  lines: Line[]
}

export interface CarryOffer {
  from: Card
  lines: Line[]
}

export interface Board {
  today: CardLines
  next: CardLines
  someday: CardLines
  carry_over: CarryOffer | null
}

export interface ArchiveRow {
  card: Card
  done: number
  total: number
}

export interface AccountSession {
  id: string
  user_agent: string
  created_at: string
  current: boolean
}

export interface Account {
  email: string
  sessions: AccountSession[]
}

export const LINES_PER_CARD = 10

export const glyphs: Record<Signal, string> = {
  empty: String.fromCodePoint(0x25cb),
  half: String.fromCodePoint(0x25d0),
  done: String.fromCodePoint(0x25cf),
  delegated: String.fromCodePoint(0x2192),
  migrated: String.fromCodePoint(0x00bb),
}

export const signalLabels: Record<Signal, string> = {
  empty: "To do",
  half: "In progress",
  done: "Done",
  delegated: "Delegated to someone else",
  migrated: "Carried over to a later day",
}

const kindLabels: Record<Kind, string> = {
  today: "Today",
  next: "Next",
  someday: "Someday",
}

export function cardId(kind: Kind, date?: string): string {
  return kind === "today" ? `today:${date}` : kind
}

export function nextSignal(s: Signal): Signal {
  switch (s) {
    case "empty":
      return "half"
    case "half":
      return "done"
    case "done":
      return "empty"
    default:
      return s
  }
}

function byPosition(a: Line, b: Line): number {
  return (
    a.position - b.position ||
    a.updated_at - b.updated_at ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
}

// Display-only copy of the phone's resolveCollisions: the first line at a
// position keeps it, and later ones take the first free row.
export function slots(lines: Line[]): {
  rows: (Line | null)[]
  overflow: Line[]
} {
  const rows: (Line | null)[] = Array.from(
    { length: LINES_PER_CARD },
    () => null
  )
  const overflow: Line[] = []
  const used = new Set<number>()
  const losers: Line[] = []
  for (const l of [...lines].sort(byPosition)) {
    if (used.has(l.position)) {
      losers.push(l)
      continue
    }
    used.add(l.position)
    if (l.position < LINES_PER_CARD) {
      rows[l.position] = l
    } else {
      overflow.push(l)
    }
  }
  for (const l of losers) {
    const free = rows.findIndex((r, i) => r === null && !used.has(i))
    if (free < 0) {
      overflow.push(l)
      continue
    }
    used.add(free)
    rows[free] = l
  }
  return { rows, overflow }
}

export function ratingAfterClick(n: 1 | 2 | 3, current: number): 0 | 1 | 2 | 3 {
  return current === n ? ((n - 1) as 0 | 1 | 2) : n
}

export function moveTargets(
  currentCardId: string,
  today: string
): { id: string; label: string }[] {
  return (["today", "next", "someday"] as Kind[])
    .map((k) => ({ id: cardId(k, today), label: kindLabels[k] }))
    .filter((t) => t.id !== currentCardId)
}

export function isFull(lines: Line[]): boolean {
  return slots(lines).rows.every((r) => r !== null)
}

export function todayCardDate(id: string): string | null {
  const date = /^today:(\d{4}-\d{2}-\d{2})$/.exec(id)?.[1]
  if (!date) {
    return null
  }
  const t = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === date
    ? date
    : null
}

export function fullCardIds(board: Board, date: string): string[] {
  return Object.entries({
    [cardId("today", date)]: board.today,
    next: board.next,
    someday: board.someday,
  })
    .filter(([, c]) => isFull(c.lines))
    .map(([id]) => id)
}
