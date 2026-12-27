import "server-only"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { UnauthorizedError } from "@/lib/api"
import { localDate, TZ_COOKIE, validTimeZone } from "@/lib/today"

export const SESSION_COOKIE = "glanced_session"

export async function getToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value || null
}

export async function requireToken(): Promise<string> {
  const token = await getToken()
  if (!token) {
    redirect("/login")
  }
  return token
}

// The server runs in UTC, so "today" comes from the browser's zone cookie.
export async function today(): Promise<string | null> {
  const tz = validTimeZone((await cookies()).get(TZ_COOKIE)?.value)
  return tz ? localDate(new Date(), tz) : null
}

export async function timeZone(): Promise<string> {
  return validTimeZone((await cookies()).get(TZ_COOKIE)?.value) ?? "UTC"
}

// An expired or revoked session surfaces as a 401 from any API call.
export async function orLogin<T>(call: Promise<T>): Promise<T> {
  try {
    return await call
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      redirect("/login")
    }
    throw err
  }
}
