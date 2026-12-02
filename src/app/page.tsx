import type { Metadata } from "next"

import { Landing } from "@/components/Landing"
import { getToken } from "@/lib/session"

export const metadata: Metadata = { alternates: { canonical: "/" } }

export default async function Home() {
  if ((await getToken()) === null) {
    return <Landing />
  }
  return <p className="px-4 py-16 text-center">Board coming</p>
}
