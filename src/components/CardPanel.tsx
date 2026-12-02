"use client"

import { useId } from "react"

import { LineRow } from "@/components/LineRow"
import { RatingDots } from "@/components/RatingDots"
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
  return (
    <section
      aria-labelledby={headingId}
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
          {cardId.startsWith("today:") && (
            <RatingDots cardId={cardId} value={data.card.card_signal} />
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
