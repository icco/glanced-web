"use client"

import { glyphs } from "@/lib/model"

export function RatingDots({ value }: { value: number }) {
  return (
    <div className="flex gap-1" role="group" aria-label="Day rating">
      {([1, 2, 3] as const).map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`Rate the day ${n}`}
          aria-pressed={value === n}
          className="cursor-pointer rounded-full px-1 text-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          {n <= value ? glyphs.done : glyphs.empty}
        </button>
      ))}
    </div>
  )
}
