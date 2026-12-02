import { describe, expect, it } from "vitest"

import {
  cardId,
  fullCardIds,
  isFull,
  type Line,
  moveTargets,
  nextSignal,
  ratingAfterClick,
  type Signal,
  slots,
  todayCardDate,
} from "@/lib/model"

function line(
  id: string,
  position: number,
  updatedAt = 100,
  signal: Signal = "empty"
): Line {
  return {
    id,
    card_id: "next",
    position,
    text: `task ${id}`,
    signal,
    migrated_to: null,
    updated_at: updatedAt,
    device_id: "phone",
    deleted: false,
  }
}

describe("cardId", () => {
  it("builds ids", () => {
    expect(cardId("next")).toBe("next")
    expect(cardId("someday")).toBe("someday")
    expect(cardId("today", "2026-12-02")).toBe("today:2026-12-02")
  })
})

describe("nextSignal", () => {
  it("cycles empty, half, done and leaves the rest", () => {
    expect(nextSignal("empty")).toBe("half")
    expect(nextSignal("half")).toBe("done")
    expect(nextSignal("done")).toBe("empty")
    expect(nextSignal("delegated")).toBe("delegated")
    expect(nextSignal("migrated")).toBe("migrated")
  })
})

describe("slots", () => {
  it("puts lines in their rows and high positions in overflow", () => {
    const { rows, overflow } = slots([
      line("a", 0),
      line("b", 3),
      line("c", 9),
      line("d", 12),
    ])
    expect(rows).toHaveLength(10)
    expect(rows[0]?.id).toBe("a")
    expect(rows[3]?.id).toBe("b")
    expect(rows[9]?.id).toBe("c")
    expect(rows.filter(Boolean)).toHaveLength(3)
    expect(overflow.map((l) => l.id)).toEqual(["d"])
  })

  it("moves the newer of two lines in one slot to the first free row", () => {
    const { rows } = slots([line("new", 2, 200), line("old", 2, 100)])
    expect(rows[2]?.id).toBe("old")
    expect(rows[0]?.id).toBe("new")
  })

  it("breaks an updated_at tie by id", () => {
    const { rows } = slots([line("b", 2, 100), line("a", 2, 100)])
    expect(rows[2]?.id).toBe("a")
    expect(rows[0]?.id).toBe("b")
  })

  it("never takes a row another line owns", () => {
    const { rows } = slots([
      line("a", 0),
      line("b", 1),
      line("x", 1, 200),
      line("c", 2),
    ])
    expect(rows.slice(0, 4).map((l) => l?.id)).toEqual(["a", "b", "c", "x"])
  })

  it("overflows a duplicate on a full card", () => {
    const lines = Array.from({ length: 10 }, (_, i) => line(`l${i}`, i))
    const { rows, overflow } = slots([...lines, line("extra", 4, 200)])
    expect(rows.every(Boolean)).toBe(true)
    expect(overflow.map((l) => l.id)).toEqual(["extra"])
  })
})

describe("ratingAfterClick", () => {
  it("sets the rating or steps back from it", () => {
    expect(ratingAfterClick(2, 2)).toBe(1)
    expect(ratingAfterClick(1, 1)).toBe(0)
    expect(ratingAfterClick(3, 0)).toBe(3)
    expect(ratingAfterClick(1, 3)).toBe(1)
  })
})

describe("moveTargets", () => {
  it("lists today, next, and someday without the current card", () => {
    expect(moveTargets("next", "2026-12-02")).toEqual([
      { id: "today:2026-12-02", label: "Today" },
      { id: "someday", label: "Someday" },
    ])
    expect(moveTargets("today:2026-11-30", "2026-12-02")).toContainEqual({
      id: "today:2026-12-02",
      label: "Today",
    })
    expect(
      moveTargets("today:2026-12-02", "2026-12-02").map((t) => t.id)
    ).toEqual(["next", "someday"])
  })
})

describe("isFull", () => {
  it("is true with ten lines in rows 0 to 9", () => {
    const lines = Array.from({ length: 10 }, (_, i) => line(`l${i}`, i))
    expect(isFull(lines)).toBe(true)
    expect(isFull(lines.slice(0, 9))).toBe(false)
    expect(isFull([...lines.slice(0, 9), line("hi", 14)])).toBe(false)
  })
})

describe("todayCardDate", () => {
  it("returns the date of a real Today card id", () => {
    expect(todayCardDate("today:2026-12-02")).toBe("2026-12-02")
    expect(todayCardDate("today:2028-02-29")).toBe("2028-02-29")
  })

  it("rejects other ids and impossible dates", () => {
    expect(todayCardDate("next")).toBeNull()
    expect(todayCardDate("someday")).toBeNull()
    expect(todayCardDate("today:2026-13-45")).toBeNull()
    expect(todayCardDate("today:2027-02-29")).toBeNull()
    expect(todayCardDate("today:2026-12-2")).toBeNull()
  })
})

describe("fullCardIds", () => {
  it("names the board cards with no free row", () => {
    const ten = Array.from({ length: 10 }, (_, i) => line(`l${i}`, i))
    const card = (id: string) => ({
      id,
      kind: "next" as const,
      date: null,
      card_signal: 0,
      updated_at: 0,
      device_id: "",
      deleted: false,
    })
    const board = {
      today: { card: card("today:2026-12-02"), lines: ten },
      next: { card: card("next"), lines: ten.slice(0, 9) },
      someday: { card: card("someday"), lines: ten },
      carry_over: null,
    }
    expect(fullCardIds(board, "2026-12-02")).toEqual([
      "today:2026-12-02",
      "someday",
    ])
  })
})
