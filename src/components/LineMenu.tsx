"use client"

import { useEffect, useRef, useTransition } from "react"
import { toast } from "sonner"

import {
  type ActionResult,
  deleteAction,
  moveAction,
  setSignalAction,
} from "@/app/actions"
import { callAction } from "@/lib/action"
import { type Line, moveTargets } from "@/lib/model"

export function LineMenu({
  line,
  cardId,
  today,
  fullCardIds,
  onClose,
}: {
  line: Line
  cardId: string
  today: string
  fullCardIds: string[]
  onClose: () => void
}) {
  const ref = useRef<HTMLUListElement>(null)
  const [, start] = useTransition()

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus()
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener("pointerdown", onPointer)
    return () => document.removeEventListener("pointerdown", onPointer)
  }, [onClose])

  function act(action: () => Promise<ActionResult>) {
    onClose()
    start(async () => {
      const res = await callAction(action)
      if (!res.ok) {
        toast.error(res.error)
      }
    })
  }

  const items = [
    {
      label: "Mark delegated",
      disabled: false,
      run: () => setSignalAction(line.id, "delegated"),
    },
    ...moveTargets(cardId, today).map((t) => ({
      label: `Move to ${t.label}`,
      disabled: fullCardIds.includes(t.id),
      run: () => moveAction(line.id, t.id),
    })),
    { label: "Delete", disabled: false, run: () => deleteAction(line.id) },
  ]

  return (
    <ul
      ref={ref}
      role="menu"
      aria-label={`Actions for ${line.text}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault()
          e.stopPropagation()
          ref.current?.parentElement
            ?.querySelector<HTMLElement>('[aria-haspopup="menu"]')
            ?.focus()
          onClose()
        }
      }}
      className="dropdown-content menu z-10 w-48 rounded-box bg-base-100 p-2 shadow-lg"
    >
      {items.map((item) => (
        <li
          key={item.label}
          role="none"
          className={item.disabled ? "menu-disabled" : ""}
        >
          <button
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => act(item.run)}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  )
}
