"use client"

import { glyphs, ratingAfterClick } from "@/lib/model"

export function RatingDots({
  value,
  busy,
  onRate,
}: {
  value: number
  busy: boolean
  onRate: (n: number) => void
}) {
  return (
    <div
      className="flex gap-1"
      role="group"
      aria-label="Day rating"
      aria-busy={busy}
    >
      {([1, 2, 3] as const).map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`Rate the day ${n}`}
          aria-pressed={value === n}
          onClick={() => onRate(ratingAfterClick(n, value))}
          className="cursor-pointer rounded-full px-1 text-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          {n <= value ? glyphs.done : glyphs.empty}
        </button>
      ))}
    </div>
  )
}
