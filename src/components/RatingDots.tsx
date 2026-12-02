"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"

import { rateAction } from "@/app/actions"
import { glyphs, ratingAfterClick } from "@/lib/model"

export function RatingDots({
  cardId,
  value,
}: {
  cardId: string
  value: number
}) {
  const [rating, setOptimisticRating] = useOptimistic(value)
  const [, start] = useTransition()

  function rate(n: 1 | 2 | 3) {
    const next = ratingAfterClick(n, rating)
    start(async () => {
      setOptimisticRating(next)
      const res = await rateAction(cardId, next)
      if (!res.ok) {
        toast.error(res.error)
      }
    })
  }

  return (
    <div className="flex gap-1" role="group" aria-label="Day rating">
      {([1, 2, 3] as const).map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`Rate the day ${n}`}
          aria-pressed={rating === n}
          onClick={() => rate(n)}
          className="cursor-pointer rounded-full px-1 text-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          {n <= rating ? glyphs.done : glyphs.empty}
        </button>
      ))}
    </div>
  )
}
