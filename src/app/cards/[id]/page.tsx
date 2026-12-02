import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CardPanel } from "@/components/CardPanel"
import { Keyboard } from "@/components/Keyboard"
import { TodaySync } from "@/components/TodaySync"
import { WaitForZone } from "@/components/WaitForZone"
import { api } from "@/lib/api"
import { fullCardIds, todayCardDate } from "@/lib/model"
import { orLogin, requireToken, today } from "@/lib/session"
import { formatDay } from "@/lib/today"

type Props = { params: Promise<{ id: string }> }

async function cardDate(params: Props["params"]): Promise<[string, string]> {
  const { id: raw } = await params
  let id: string
  try {
    id = decodeURIComponent(raw)
  } catch {
    notFound()
  }
  const date = todayCardDate(id)
  if (!date) {
    notFound()
  }
  return [id, date]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [, date] = await cardDate(params)
  return { title: formatDay(date) }
}

export default async function CardPage({ params }: Props) {
  const [id, date] = await cardDate(params)
  const token = await requireToken()
  const now = await today()
  if (!now) {
    return <WaitForZone />
  }
  const [data, board] = await Promise.all([
    orLogin(api().getCard(token, id)),
    orLogin(api().getBoard(token, now)),
  ])

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-8">
      <TodaySync />
      <Link
        href="/archive"
        className="text-base-content/70 hover:text-base-content"
      >
        Back to Archive
      </Link>
      <CardPanel
        title={formatDay(date)}
        subtitle={date.slice(0, 4)}
        cardId={id}
        data={data}
        today={now}
        fullCardIds={fullCardIds(board, now)}
      />
      <Keyboard />
    </div>
  )
}
