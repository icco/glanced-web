"use client"

import { glyphs, type Line, type Signal, signalLabels } from "@/lib/model"

const signalColors: Record<Signal, string> = {
  empty: "text-base-content/70",
  half: "text-warning",
  done: "text-success",
  delegated: "text-info",
  migrated: "text-base-content/50",
}

export function LineRow({
  number,
  line,
}: {
  number: number
  line: Line | null
}) {
  const muted = line?.signal === "done" || line?.signal === "migrated"
  return (
    <li className="flex min-h-11 items-center gap-2 border-b border-base-300 last:border-b-0">
      <span className="w-6 shrink-0 text-right text-xs text-base-content/50 tabular-nums">
        {number}
      </span>
      {line ? (
        <>
          <button
            type="button"
            aria-label={signalLabels[line.signal]}
            title={signalLabels[line.signal]}
            className={`btn btn-square btn-ghost text-lg btn-sm ${signalColors[line.signal]}`}
          >
            {glyphs[line.signal]}
          </button>
          <span
            className={`min-w-0 flex-1 break-words ${muted ? "text-base-content/60" : ""} ${line.signal === "migrated" ? "line-through" : ""}`}
          >
            {line.text}
          </span>
        </>
      ) : (
        <span className="flex-1" />
      )}
    </li>
  )
}
