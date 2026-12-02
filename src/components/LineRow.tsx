"use client"

import {
  type KeyboardEvent,
  useCallback,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react"
import { toast } from "sonner"

import { deleteAction, saveLineAction, setSignalAction } from "@/app/actions"
import { LineMenu } from "@/components/LineMenu"
import { callAction } from "@/lib/action"
import {
  glyphs,
  type Line,
  nextSignal,
  type Signal,
  signalLabels,
} from "@/lib/model"

const signalColors: Record<Signal, string> = {
  empty: "text-base-content/70",
  half: "text-base-content dark:text-warning",
  done: "text-base-content dark:text-success",
  delegated: "text-base-content dark:text-info",
  migrated: "text-base-content/50",
}

export function LineRow({
  cardId,
  position,
  number,
  line,
  today,
  fullCardIds,
}: {
  cardId: string
  position: number
  number: number
  line: Line | null
  today: string
  fullCardIds: string[]
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const [saving, startSave] = useTransition()
  const [changing, startSignal] = useTransition()
  const [signal, setOptimisticSignal] = useOptimistic(line?.signal ?? "empty")
  const settled = useRef(false)
  const rowRef = useRef<HTMLLIElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  function edit() {
    settled.current = false
    setDraft(line?.text ?? "")
    setEditing(true)
  }

  // Keyboard edits hand focus back to the row; blur-saves leave it where the
  // user clicked.
  function finish(refocus: boolean) {
    settled.current = true
    setEditing(false)
    if (refocus) {
      rowRef.current?.focus()
    }
  }

  function save(refocus: boolean) {
    if (settled.current || saving) {
      return
    }
    if (draft === (line?.text ?? "")) {
      finish(refocus)
      return
    }
    settled.current = true
    startSave(async () => {
      const res = await callAction(() =>
        saveLineAction(cardId, position, line?.id ?? null, draft)
      )
      if (res.ok) {
        finish(refocus)
        return
      }
      settled.current = false
      toast.error(res.error)
    })
  }

  function setSignal(next: Signal) {
    if (!line) {
      return
    }
    startSignal(async () => {
      setOptimisticSignal(next)
      const res = await callAction(() => setSignalAction(line.id, next))
      if (!res.ok) {
        toast.error(res.error)
      }
    })
  }

  function cycle() {
    if (signal !== "delegated" && signal !== "migrated") {
      setSignal(nextSignal(signal))
    }
  }

  function remove() {
    if (!line) {
      return
    }
    startSignal(async () => {
      const res = await callAction(() => deleteAction(line.id))
      if (!res.ok) {
        toast.error(res.error)
      }
    })
  }

  function onRowKey(e: KeyboardEvent<HTMLLIElement>) {
    if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) {
      return
    }
    const run: Record<string, () => void> = {
      Enter: edit,
      e: edit,
      " ": cycle,
      d: () => setSignal("delegated"),
      m: () => setMenuOpen(true),
      x: remove,
      Delete: remove,
    }
    const action = run[e.key]
    if (!action || (!line && e.key !== "Enter" && e.key !== "e")) {
      return
    }
    e.preventDefault()
    action()
  }

  const muted = signal === "done" || signal === "migrated"
  return (
    <li
      ref={rowRef}
      tabIndex={-1}
      aria-busy={saving || changing}
      data-line-row=""
      onKeyDown={onRowKey}
      className="flex min-h-11 items-center gap-2 rounded-field border-b border-base-300 last:border-b-0 focus:outline-2 focus:-outline-offset-2 focus:outline-primary"
    >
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
          onBlur={() => save(false)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) {
              return
            }
            if (e.key === "Enter") {
              e.preventDefault()
              save(true)
            } else if (e.key === "Escape") {
              e.preventDefault()
              finish(true)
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
      {line && !editing && (
        <div
          className={`dropdown dropdown-end ${menuOpen ? "dropdown-open" : ""}`}
        >
          <button
            type="button"
            aria-label="Line menu"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="btn btn-square btn-ghost text-base-content/50 btn-sm hover:text-base-content"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="currentColor"
            >
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </button>
          {menuOpen && (
            <LineMenu
              line={line}
              cardId={cardId}
              today={today}
              fullCardIds={fullCardIds}
              onClose={closeMenu}
            />
          )}
        </div>
      )}
    </li>
  )
}
