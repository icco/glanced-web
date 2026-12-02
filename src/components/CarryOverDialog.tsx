"use client"

import { useEffect, useId, useRef, useState, useTransition } from "react"
import { toast } from "sonner"

import { carryOverAction } from "@/app/actions"
import { callAction } from "@/lib/action"
import { type CarryOffer, glyphs } from "@/lib/model"

const DISMISSED_KEY = "glanced:carryover-dismissed"

function dismissedFor(): string | null {
  try {
    return localStorage.getItem(DISMISSED_KEY)
  } catch {
    return null
  }
}

export function CarryOverDialog({
  offer,
  today,
}: {
  offer: CarryOffer
  today: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [selected, setSelected] = useState(
    () => new Set(offer.lines.map((l) => l.id))
  )
  const [pending, start] = useTransition()

  useEffect(() => {
    if (dismissedFor() !== today) {
      ref.current?.showModal()
    }
  }, [today])

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }

  function notNow() {
    try {
      localStorage.setItem(DISMISSED_KEY, today)
    } catch (err) {
      console.error(err)
    }
    ref.current?.close()
  }

  function carry() {
    const ids = offer.lines.map((l) => l.id).filter((id) => selected.has(id))
    start(async () => {
      const res = await callAction(() =>
        carryOverAction(offer.from.id, today, ids)
      )
      if (res.ok) {
        ref.current?.close()
        return
      }
      toast.error(res.error)
    })
  }

  return (
    <dialog ref={ref} aria-labelledby={titleId} className="modal">
      <div className="modal-box">
        <h2 id={titleId} className="text-lg font-bold">
          Carry over from yesterday?
        </h2>
        <ul className="my-4 space-y-2">
          {offer.lines.map((l) => (
            <li key={l.id}>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={selected.has(l.id)}
                  onChange={(e) => toggle(l.id, e.target.checked)}
                />
                <span aria-hidden="true" className="w-4 text-center">
                  {glyphs[l.signal]}
                </span>
                <span>{l.text}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="modal-action">
          <button type="button" className="btn btn-ghost" onClick={notNow}>
            Not now
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || selected.size === 0}
            onClick={carry}
          >
            Carry over
          </button>
        </div>
      </div>
    </dialog>
  )
}
