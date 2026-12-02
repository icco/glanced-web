"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { TZ_COOKIE } from "@/lib/today"

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1)
}

export function TodaySync() {
  const router = useRouter()

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (readCookie(TZ_COOKIE) !== tz) {
      document.cookie = `${TZ_COOKIE}=${tz}; path=/; max-age=31536000; samesite=lax`
      router.refresh()
    }
    // A failed refresh reloads the whole page, so skip it while offline or
    // while a line editor holds a draft; the next save refreshes anyway.
    const sync = () => {
      if (
        !navigator.onLine ||
        document.querySelector("[data-line-row] input")
      ) {
        return
      }
      router.refresh()
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        sync()
      }
    }
    window.addEventListener("focus", sync)
    window.addEventListener("online", sync)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.removeEventListener("focus", sync)
      window.removeEventListener("online", sync)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [router])

  return null
}
