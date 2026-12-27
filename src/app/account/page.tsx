import type { Metadata } from "next"

import {
  changePasswordAction,
  deleteAccountAction,
  revokeSessionAction,
  signOutAction,
} from "@/app/account/actions"
import { errors, lookup, MIN_PASSWORD_LENGTH, notices } from "@/lib/account"
import { api } from "@/lib/api"
import { orLogin, requireToken, timeZone } from "@/lib/session"
import { formatDate } from "@/lib/today"

export const metadata: Metadata = { title: "Account" }

const fieldClass = "flex flex-col gap-1 text-sm"

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string | string[]; error?: string | string[] }>
}) {
  const token = await requireToken()
  const [account, zone, { done, error }] = await Promise.all([
    orLogin(api().getAccount(token)),
    timeZone(),
    searchParams,
  ])
  const notice = lookup(notices, done)
  const problem = lookup(errors, error)

  return (
    <div className="mx-auto max-w-2xl space-y-10 px-4 py-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Your account</h1>
        {problem && (
          <div
            role="alert"
            className="alert alert-soft alert-error text-base-content"
          >
            {problem}
          </div>
        )}
        {notice && !problem && (
          <div
            role="status"
            className="alert alert-soft alert-success text-base-content"
          >
            {notice}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p>
            Signed in as <strong>{account.email}</strong>.
          </p>
          <form action={signOutAction}>
            <button type="submit" className="btn btn-sm">
              Sign out
            </button>
          </form>
        </div>
        <p className="text-base-content/70">
          Use this email and password in the Glanced app&apos;s Settings to sync
          your cards.
        </p>
      </div>

      <section aria-labelledby="devices-heading" className="space-y-3">
        <h2 id="devices-heading" className="text-xl font-semibold">
          Devices
        </h2>
        <div className="overflow-x-auto rounded-box bg-base-200">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Device</th>
                <th scope="col">Signed in</th>
                <th scope="col">
                  <span className="sr-only">Sign out</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {account.sessions.map((s) => {
                const device = s.user_agent || "Unknown device"
                return (
                  <tr key={s.id}>
                    <td className="break-words">{device}</td>
                    <td className="whitespace-nowrap">
                      {formatDate(s.created_at, zone)}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      {s.current ? (
                        "This browser"
                      ) : (
                        <form action={revokeSessionAction}>
                          <input type="hidden" name="id" value={s.id} />
                          <button
                            type="submit"
                            aria-label={`Sign out ${device}`}
                            className="btn btn-ghost btn-sm"
                          >
                            Sign out
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="password-heading" className="space-y-3">
        <h2 id="password-heading" className="text-xl font-semibold">
          Change password
        </h2>
        <form
          action={changePasswordAction}
          className="flex max-w-sm flex-col gap-3"
        >
          <label className={fieldClass}>
            Current password
            <input
              type="password"
              name="current"
              required
              autoComplete="current-password"
              className="input w-full"
            />
          </label>
          <label className={fieldClass}>
            New password (at least {MIN_PASSWORD_LENGTH} characters)
            <input
              type="password"
              name="new"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              className="input w-full"
            />
          </label>
          <button type="submit" className="btn self-start btn-primary">
            Change password
          </button>
        </form>
      </section>

      <section aria-labelledby="delete-heading" className="space-y-3">
        <h2 id="delete-heading" className="text-xl font-semibold">
          Delete account
        </h2>
        <p className="text-base-content/70">
          This deletes your account and every card on the server. Cards already
          on your phone stay there.
        </p>
        <form
          action={deleteAccountAction}
          className="flex max-w-sm flex-col gap-3"
        >
          <label className={fieldClass}>
            Password
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className="input w-full"
            />
          </label>
          <button type="submit" className="btn self-start btn-error">
            Delete account
          </button>
        </form>
      </section>
    </div>
  )
}
