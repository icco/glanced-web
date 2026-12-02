import type { Metadata } from "next"
import Link from "next/link"

import { Keyboard } from "@/components/Keyboard"
import { TodaySync } from "@/components/TodaySync"
import { WaitForZone } from "@/components/WaitForZone"
import { api } from "@/lib/api"
import { glyphs, todayCardDate } from "@/lib/model"
import { orLogin, requireToken, today } from "@/lib/session"
import { formatDay } from "@/lib/today"

export const metadata: Metadata = { title: "Archive" }

function Dots({ n }: { n: number }) {
  return (
    <span role="img" aria-label={`Rated ${n} of 3`} className="text-sm">
      {[1, 2, 3].map((i) => (i <= n ? glyphs.done : glyphs.empty)).join("")}
    </span>
  )
}

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ before?: string | string[] }>
}) {
  const token = await requireToken()
  const date = await today()
  if (!date) {
    return <WaitForZone />
  }
  const { before } = await searchParams
  const from =
    (typeof before === "string" && todayCardDate(`today:${before}`)) || date
  const { cards, more } = await orLogin(api().getArchive(token, from))
  const year = date.slice(0, 4)
  const last = cards.at(-1)?.card.date

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <TodaySync />
      <h1 className="text-3xl font-bold">Archive</h1>
      {cards.length === 0 ? (
        <p className="text-base-content/70">Past Today cards show up here.</p>
      ) : (
        <ul className="divide-y divide-base-300 rounded-box bg-base-200">
          {cards.map(({ card, done, total }) => (
            <li key={card.id}>
              <Link
                href={`/cards/${card.id}`}
                className="flex items-center gap-4 px-4 py-3 hover:bg-base-300 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="font-medium">
                  {formatDay(card.date ?? "")}
                  {card.date?.slice(0, 4) !== year &&
                    `, ${card.date?.slice(0, 4)}`}
                </span>
                <span className="text-base-content/70">
                  {done}/{total} done
                </span>
                <span className="ml-auto">
                  <Dots n={card.card_signal} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more && last && (
        <Link href={`/archive?before=${last}`} className="btn btn-ghost">
          Load more
        </Link>
      )}
      <Keyboard />
    </div>
  )
}
