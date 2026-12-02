"use client"

import { type KeyboardEvent, useId, useOptimistic, useTransition } from "react"
import { toast } from "sonner"

import { rateAction } from "@/app/actions"
import { LineRow } from "@/components/LineRow"
import { RatingDots } from "@/components/RatingDots"
import { callAction } from "@/lib/action"
import { type CardLines, LINES_PER_CARD, slots } from "@/lib/model"

export function CardPanel({
  title,
  subtitle,
  cardId,
  data,
  today,
  fullCardIds,
}: {
  title: string
  subtitle?: string
  cardId: string
  data: CardLines
  today: string
  fullCardIds: string[]
}) {
  const headingId = useId()
  const { rows, overflow } = slots(data.lines)
  const isToday = cardId.startsWith("today:")
  const [rating, setOptimisticRating] = useOptimistic(data.card.card_signal)
  const [ratingBusy, start] = useTransition()

  function rate(n: number) {
    start(async () => {
      setOptimisticRating(n)
      const res = await callAction(() => rateAction(cardId, n))
      if (!res.ok) {
        toast.error(res.error)
      }
    })
  }

  function onKey(e: KeyboardEvent<HTMLElement>) {
    const row =
      e.target instanceof HTMLElement && e.target.matches("[data-line-row]")
    if (
      !isToday ||
      !row ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      !/^[0-3]$/.test(e.key)
    ) {
      return
    }
    e.preventDefault()
    rate(Number(e.key))
  }

  return (
    <section
      aria-labelledby={headingId}
      data-card-panel=""
      onKeyDown={onKey}
      data-card-id={cardId}
      className="card min-w-0 bg-base-200 shadow-sm"
    >
      <div className="card-body gap-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id={headingId} className="card-title">
            {title}{" "}
            {subtitle && (
              <span className="text-base font-normal text-base-content/70">
                {subtitle}
              </span>
            )}
          </h2>
          {isToday && (
            <RatingDots value={rating} busy={ratingBusy} onRate={rate} />
          )}
        </div>
        <ol>
          {rows.map((line, i) => (
            <LineRow
              key={line?.id ?? `slot-${i}`}
              cardId={cardId}
              position={i}
              number={i + 1}
              line={line}
              today={today}
              fullCardIds={fullCardIds}
            />
          ))}
          {overflow.map((line, i) => (
            <LineRow
              key={line.id}
              cardId={cardId}
              position={line.position}
              number={LINES_PER_CARD + i + 1}
              line={line}
              today={today}
              fullCardIds={fullCardIds}
            />
          ))}
        </ol>
      </div>
    </section>
  )
}
