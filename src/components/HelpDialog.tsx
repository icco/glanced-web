"use client"

import { useEffect, useId, useRef } from "react"

import { glyphs, LINES_PER_CARD, type Signal, signalLabels } from "@/lib/model"

type Item = [string, string]

const signals: Signal[] = ["empty", "half", "done", "delegated", "migrated"]

const sections: { title: string; items: Item[] }[] = [
  {
    title: "Cards",
    items: [
      ["Today", "A fresh card every day. Past days go to Archive."],
      ["Next", "Things to do soon. One card that stays from day to day."],
      ["Someday", "Things to do eventually. Also stays from day to day."],
      ["Archive", "Past Today cards. Click one to open it."],
    ],
  },
  {
    title: "Lines",
    items: [
      [
        `1-${LINES_PER_CARD}`,
        `Each card has ${LINES_PER_CARD} lines. A number marks an empty line. Click it to add a task.`,
      ],
      ["Click", "Click a line to edit it. Clear the text to delete it."],
      [
        "Click a dot",
        `Cycles ${glyphs.empty} to ${glyphs.half} to ${glyphs.done} and back. Delegated and carried-over dots stay as they are.`,
      ],
      [
        "Line menu",
        "Opens the line menu: Mark delegated, Move to another card, or Delete.",
      ],
    ],
  },
  {
    title: "Today",
    items: [
      [
        `${glyphs.done}${glyphs.done}${glyphs.empty}`,
        "Click the dots at the top of a Today card to rate the day from 0 to 3. Click the highest filled dot again to lower it.",
      ],
      [
        "Carry over",
        `On a new day, Glanced offers to copy unfinished lines from your last Today card. Untick any to leave behind. Copied lines get ${glyphs.migrated} on the old card.`,
      ],
    ],
  },
  {
    title: "Keyboard",
    items: [
      ["j / k", "Next or previous line in the card (or Down / Up)"],
      ["h / l", "Previous or next card (or Left / Right)"],
      ["Enter / e", "Edit the line"],
      ["Space", "Cycle the signal"],
      ["d", "Mark delegated"],
      ["m", "Open the line menu"],
      ["x / Delete", "Delete the line"],
      ["0-3", "Rate the day (Today card)"],
      ["t / a", "Board / Archive"],
      ["?", "This help"],
    ],
  },
]

function Rows({ items }: { items: Item[] }) {
  return (
    <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2">
      {items.map(([symbol, meaning]) => (
        <div key={symbol} className="contents">
          <dt className="font-semibold">{symbol}</dt>
          <dd className="text-base-content/80">{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

export function HelpDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (open && d && !d.open) {
      d.showModal()
    } else if (!open && d?.open) {
      d.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="modal"
    >
      <div className="modal-box max-w-2xl space-y-6">
        <h2 id={titleId} className="text-2xl font-bold">
          Help
        </h2>
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">Line dots</h3>
          <Rows items={signals.map((s) => [glyphs[s], signalLabels[s]])} />
          <p className="text-sm text-base-content/70">
            Done and carried-over lines are dimmed. Carried-over lines are also
            struck through.
          </p>
        </section>
        {sections.map((s) => (
          <section key={s.title} className="space-y-3">
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <Rows items={s.items} />
          </section>
        ))}
        <div className="modal-action">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit">Close</button>
      </form>
    </dialog>
  )
}
