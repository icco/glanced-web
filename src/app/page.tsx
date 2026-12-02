import type { Metadata } from "next"

import { Board } from "@/components/Board"
import { Landing } from "@/components/Landing"
import { TodaySync } from "@/components/TodaySync"
import { getToken, today } from "@/lib/session"

export const metadata: Metadata = { alternates: { canonical: "/" } }

export default async function Home() {
  const token = await getToken()
  if (token === null) {
    return <Landing />
  }
  const date = await today()
  return (
    <>
      <TodaySync />
      {date ? (
        <Board token={token} date={date} />
      ) : (
        <div className="grid place-items-center py-20">
          <span className="loading loading-md loading-dots" />
          <span className="sr-only">Loading</span>
        </div>
      )}
    </>
  )
}
