"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { MIN_PASSWORD_LENGTH } from "@/lib/account"
import { api, ApiError, UnauthorizedError, WrongPasswordError } from "@/lib/api"
import { getToken, requireToken, SESSION_COOKIE } from "@/lib/session"

type Outcome = "ok" | "wrong-password" | "invalid" | "failed"

async function attempt(
  call: (token: string) => Promise<void>
): Promise<Outcome> {
  const token = await requireToken()
  let failure: unknown = null
  try {
    await call(token)
  } catch (err) {
    failure = err
  }
  if (failure === null) {
    return "ok"
  }
  if (failure instanceof UnauthorizedError) {
    redirect("/login")
  }
  if (failure instanceof WrongPasswordError) {
    return "wrong-password"
  }
  if (failure instanceof ApiError && failure.status === 400) {
    return "invalid"
  }
  console.error(failure)
  return "failed"
}

function field(form: FormData, name: string): string {
  const value = form.get(name)
  return typeof value === "string" ? value : ""
}

async function endSession(to: string): Promise<never> {
  ;(await cookies()).delete(SESSION_COOKIE)
  redirect(to)
}

export async function signOutAction(): Promise<void> {
  const token = await getToken()
  let failure: unknown = null
  if (token) {
    try {
      await api().logout(token)
    } catch (err) {
      failure = err
    }
  }
  // A 401 means the session is already gone, which is what sign out wants.
  if (failure !== null && !(failure instanceof UnauthorizedError)) {
    console.error(failure)
    redirect("/account?error=failed")
  }
  await endSession("/login")
}

export async function revokeSessionAction(form: FormData): Promise<void> {
  const id = field(form, "id")
  const outcome = await attempt((t) => api().revokeSession(t, id))
  redirect(outcome === "ok" ? "/account?done=revoked" : "/account?error=failed")
}

export async function changePasswordAction(form: FormData): Promise<void> {
  const next = field(form, "new")
  if (next.length < MIN_PASSWORD_LENGTH) {
    redirect("/account?error=weak-password")
  }
  const outcome = await attempt((t) =>
    api().changePassword(t, field(form, "current"), next)
  )
  switch (outcome) {
    case "ok":
      redirect("/account?done=password")
    case "wrong-password":
      redirect("/account?error=wrong-password")
    case "invalid":
      redirect("/account?error=weak-password")
    default:
      redirect("/account?error=failed")
  }
}

export async function deleteAccountAction(form: FormData): Promise<void> {
  const outcome = await attempt((t) =>
    api().deleteAccount(t, field(form, "password"))
  )
  switch (outcome) {
    case "ok":
      await endSession("/signup")
    case "wrong-password":
      redirect("/account?error=delete-wrong-password")
    default:
      redirect("/account?error=failed")
  }
}
