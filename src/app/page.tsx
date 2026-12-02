import type { Metadata } from "next"

import { Board } from "@/components/Board"
import { Landing } from "@/components/Landing"
import { TodaySync } from "@/components/TodaySync"
import { WaitForZone } from "@/components/WaitForZone"
import { getToken, today } from "@/lib/session"

export const metadata: Metadata = { alternates: { canonical: "/" } }

export default async function Home() {
  const token = await getToken()
  if (token === null) {
    return <Landing />
  }
  const date = await today()
  if (!date) {
    return <WaitForZone />
  }
  return (
    <>
      <TodaySync />
      <Board token={token} date={date} />
    </>
  )
}
