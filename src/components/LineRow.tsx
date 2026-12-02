"use client"

import { useOptimistic, useRef, useState, useTransition } from "react"
import { toast } from "sonner"

import { saveLineAction, setSignalAction } from "@/app/actions"
import {
  glyphs,
  type Line,
  nextSignal,
  type Signal,
  signalLabels,
} from "@/lib/model"

const signalColors: Record<Signal, string> = {
  empty: "text-base-content/70",
  half: "text-warning",
  done: "text-success",
  delegated: "text-info",
  migrated: "text-base-content/50",
}

export function LineRow({
  cardId,
  position,
  number,
  line,
}: {
  cardId: string
  position: number
  number: number
  line: Line | null
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const [saving, startSave] = useTransition()
  const [, startSignal] = useTransition()
  const [signal, setOptimisticSignal] = useOptimistic(line?.signal ?? "empty")
  const settled = useRef(false)

  function edit() {
    settled.current = false
    setDraft(line?.text ?? "")
    setEditing(true)
  }

  function cancel() {
    settled.current = true
    setEditing(false)
  }

  function save() {
    if (settled.current || saving) {
      return
    }
    if (draft === (line?.text ?? "")) {
      cancel()
      return
    }
    settled.current = true
    startSave(async () => {
      const res = await saveLineAction(
        cardId,
        position,
        line?.id ?? null,
        draft
      )
      if (res.ok) {
        setEditing(false)
        return
      }
      settled.current = false
      toast.error(res.error)
    })
  }

  function cycle() {
    if (!line || signal === "delegated" || signal === "migrated") {
      return
    }
    const next = nextSignal(signal)
    startSignal(async () => {
      setOptimisticSignal(next)
      const res = await setSignalAction(line.id, next)
      if (!res.ok) {
        toast.error(res.error)
      }
    })
  }

  const muted = signal === "done" || signal === "migrated"
  return (
    <li className="flex min-h-11 items-center gap-2 border-b border-base-300 last:border-b-0">
      <span className="w-6 shrink-0 text-right text-xs text-base-content/50 tabular-nums">
        {number}
      </span>
      {line && (
        <button
          type="button"
          aria-label={signalLabels[signal]}
          title={signalLabels[signal]}
          onClick={cycle}
          className={`btn btn-square btn-ghost text-lg btn-sm ${signalColors[signal]}`}
        >
          {glyphs[signal]}
        </button>
      )}
      {editing ? (
        <input
          autoFocus
          aria-label={`Line ${number}`}
          value={draft}
          readOnly={saving}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) {
              return
            }
            if (e.key === "Enter") {
              e.preventDefault()
              save()
            } else if (e.key === "Escape") {
              e.preventDefault()
              cancel()
            }
          }}
          className="input min-w-0 flex-1 input-sm"
        />
      ) : (
        <button
          type="button"
          onClick={edit}
          aria-label={line ? undefined : `Add a line in row ${number}`}
          className={`min-h-10 min-w-0 flex-1 cursor-text text-left break-words ${muted ? "text-base-content/60" : ""} ${signal === "migrated" ? "line-through" : ""}`}
        >
          {line?.text}
        </button>
      )}
    </li>
  )
}
