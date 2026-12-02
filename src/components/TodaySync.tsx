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
    const onFocus = () => router.refresh()
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        router.refresh()
      }
    }
    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.removeEventListener("focus", onFocus)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [router])

  return null
}
